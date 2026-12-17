<?php

use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\HabitCheckIn;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\User;
use App\Notifications\DueReminder;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('dashboard shows stats, focus todos and active project progress for the current user', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $project = Project::factory()->for($user)->create(['title' => 'Active build']);
    Todo::factory()->for($user)->for($project)->create(['title' => 'Done task', 'status' => 'completed']);
    Todo::factory()->for($user)->for($project)->create(['title' => 'Open task', 'status' => 'todo']);
    Todo::factory()->for($user)->overdue()->create(['title' => 'Late task']);
    Todo::factory()->for($user)->dueToday()->create(['title' => 'Today task']);
    Todo::factory()->for($otherUser)->overdue()->create(['title' => 'Foreign task']);
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.active_projects', 1)
            ->where('stats.open_todos', 3)
            ->where('stats.overdue_todos', 1)
            ->where('stats.due_today', 1)
            ->has('focusTodos', 2)
            ->where('focusTodos.0.title', 'Late task')
            ->where('focusTodos.1.title', 'Today task')
            ->where('activeProjects.0.title', 'Active build')
            ->where('activeProjects.0.todos_count', 2)
            ->where('activeProjects.0.completed_todos_count', 1)
            ->where('activeProjects.0.progress', 50));
});

test('dashboard shows goal progress, opportunity pipeline and recently updated items', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create(['title' => 'Ship app']);
    Todo::factory()->for($user)->for($goal)->completed()->create();
    Todo::factory()->for($user)->for($goal)->create();
    Opportunity::factory()->for($user)->create(['title' => 'Open deal', 'status' => 'persuing']);
    Opportunity::factory()->for($user)->won()->create(['title' => 'Won deal']);
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.active_goals', 1)
            ->where('stats.open_opportunities', 1)
            ->where('activeGoals.0.title', 'Ship app')
            ->where('activeGoals.0.progress', 50)
            ->where('opportunityPipeline.0.count', 0)
            ->where('opportunityPipeline.2.count', 1)
            ->where('opportunityPipeline.3.count', 1)
            ->has('recentItems'));
});

test('dashboard shows todays habits and upcoming agenda for the current user', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $habit = Habit::factory()->for($user)->create(['title' => 'Stretch']);
    HabitCheckIn::factory()->for($habit)->create(['date' => now()->toDateString()]);
    Habit::factory()->for($user)->paused()->create(['title' => 'Paused habit']);
    Habit::factory()->for($otherUser)->create(['title' => 'Foreign habit']);
    Schedule::factory()->for($user)->create([
        'title' => 'Focus block',
        'starts_at' => now()->addDay()->setTime(9, 0),
        'ends_at' => now()->addDay()->setTime(10, 0),
    ]);
    Event::factory()->for($user)->create([
        'title' => 'Team sync',
        'starts_at' => now()->addDay()->setTime(18, 0),
        'ends_at' => now()->addDay()->setTime(19, 0),
    ]);
    Event::factory()->for($otherUser)->create(['title' => 'Foreign event']);
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('todayHabits', 1)
            ->where('todayHabits.0.title', 'Stretch')
            ->where('todayHabits.0.checked_today', true)
            ->has('upcomingAgenda', 2)
            ->where('upcomingAgenda.0.title', 'Focus block')
            ->where('upcomingAgenda.0.type', 'schedule')
            ->where('upcomingAgenda.1.title', 'Team sync')
            ->where('upcomingAgenda.1.type', 'event'));
});

test('dashboard shares unread reminder notifications', function () {
    $user = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();
    $this->artisan('reminders:send-due')->assertSuccessful();
    $this->actingAs($user);

    expect($user->notifications()->first()->type)->toBe(DueReminder::class);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('notifications.unread_count', 1)
            ->has('notifications.items', 1)
            ->where('notifications.items.0.title', 'Due reminders'));
});

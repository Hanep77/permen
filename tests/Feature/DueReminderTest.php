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
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;

function markAllReadUser(): User
{
    return User::factory()->create();
}

test('scheduled reminder sends a database notification to users with due items', function () {
    Notification::fake();
    $user = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();
    Todo::factory()->for($user)->dueToday()->create();
    Opportunity::factory()->for($user)->overdue()->create();
    Goal::factory()->for($user)->create(['target_date' => now()->addDay()->toDateString()]);
    Project::factory()->for($user)->create(['target_date' => now()->addDay()->toDateString()]);

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertSentTo($user, DueReminder::class, function (DueReminder $notification) use ($user): bool {
        return $notification->reminderDate === now()->toDateString()
            && count($notification->lines) === 5
            && $user->id !== null;
    });
});

test('scheduled reminder includes todays events and unchecked daily habits', function () {
    Notification::fake();
    $user = User::factory()->create();
    Event::factory()->for($user)->create(['starts_at' => now()->setTime(12, 0)]);
    Habit::factory()->for($user)->create();
    $checkedHabit = Habit::factory()->for($user)->create();
    HabitCheckIn::factory()->for($checkedHabit)->create(['date' => now()->toDateString()]);
    Habit::factory()->for($user)->weekly()->create();

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertSentTo($user, DueReminder::class, function (DueReminder $notification): bool {
        return count($notification->lines) === 2
            && in_array('1 event today', $notification->lines, true)
            && in_array('1 habit left to check in', $notification->lines, true);
    });
});

test('scheduled reminder includes recurring schedules occurring today', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));
    Notification::fake();
    $user = User::factory()->create();
    Schedule::factory()->for($user)->create([
        'recurrence' => 'daily',
        'starts_at' => Carbon::parse('2026-12-01 09:00:00'),
        'ends_at' => Carbon::parse('2026-12-01 10:00:00'),
    ]);

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertSentTo($user, DueReminder::class, function (DueReminder $notification): bool {
        return $notification->lines === ['1 schedule today'];
    });
});

test('scheduled reminder skips users without due items', function () {
    Notification::fake();
    $user = User::factory()->create();
    Todo::factory()->for($user)->create(['due_date' => now()->addDays(10)]);

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertNothingSentTo($user);
});

test('scheduled reminder only sends one notification per user per day', function () {
    $user = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();

    $this->artisan('reminders:send-due')->assertSuccessful();
    $this->artisan('reminders:send-due')->assertSuccessful();

    expect($user->notifications()->count())->toBe(1);
    expect($user->unreadNotifications()->count())->toBe(1);
});

test('marking notifications read only clears the current users notifications', function () {
    $user = markAllReadUser();
    $otherUser = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();
    Todo::factory()->for($otherUser)->overdue()->create();
    $this->artisan('reminders:send-due')->assertSuccessful();
    $this->actingAs($user);

    $this->post(route('notifications.read-all'))->assertRedirect();

    expect($user->unreadNotifications()->count())->toBe(0);
    expect($user->notifications()->count())->toBe(1);
    expect($otherUser->unreadNotifications()->count())->toBe(1);
});

test('guests cannot mark notifications read', function () {
    $this->post(route('notifications.read-all'))->assertRedirect(route('login'));
});

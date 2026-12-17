<?php

use App\Models\Habit;
use App\Models\HabitCheckIn;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

function habitPayload(array $overrides = []): array
{
    return [
        'title' => 'Meditate',
        'description' => 'Ten minutes each morning',
        'frequency' => 'daily',
        'status' => 'active',
        'start_date' => now()->subWeek()->toDateString(),
        ...$overrides,
    ];
}

test('habits index lists current users habits with check-in stats and filters', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $habit = Habit::factory()->for($user)->create([
        'title' => 'Daily reading',
        'frequency' => 'daily',
        'status' => 'active',
        'start_date' => '2026-12-01',
    ]);
    HabitCheckIn::factory()->for($habit)->create(['date' => '2026-12-17']);
    HabitCheckIn::factory()->for($habit)->create(['date' => '2026-12-16']);
    HabitCheckIn::factory()->for($habit)->create(['date' => '2026-12-14']);

    Habit::factory()->for($user)->weekly()->paused()->create(['title' => 'Weekly review']);
    Habit::factory()->for($otherUser)->create(['title' => 'Foreign reading']);
    $this->actingAs($user);

    $this->get(route('habits.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('habits/index')
            ->has('habits.data', 2));

    $this->get(route('habits.index', ['search' => 'reading']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('habits.data', 1)
            ->where('habits.data.0.title', 'Daily reading')
            ->where('habits.data.0.checked_today', true)
            ->where('habits.data.0.current_streak', 2)
            ->where('habits.data.0.longest_streak', 2)
            ->where('habits.data.0.check_ins_this_week', 3));

    $this->get(route('habits.index', ['status' => 'paused']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('habits.data', 1)
            ->where('habits.data.0.title', 'Weekly review'));

    $this->get(route('habits.index', ['frequency' => 'weekly']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('habits.data', 1)
            ->where('habits.data.0.title', 'Weekly review'));
});

test('future-start habits are hidden from today views and reminders', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    Habit::factory()->for($user)->create([
        'title' => 'Future habit',
        'start_date' => '2026-12-20',
    ]);
    Habit::factory()->for($user)->create([
        'title' => 'Started habit',
        'start_date' => '2026-12-10',
    ]);
    $this->actingAs($user);

    $this->get(route('habits.index', ['search' => 'Future']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('habits.data', 1)
            ->where('habits.data.0.title', 'Future habit')
            ->where('habits.data.0.is_started', false));

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('todayHabits', 1)
            ->where('todayHabits.0.title', 'Started habit'));

    Notification::fake();
    $reminderUser = User::factory()->create();
    Habit::factory()->for($reminderUser)->create([
        'start_date' => '2026-12-20',
    ]);

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertNothingSentTo($reminderUser);
});

test('a habit can be created and updated by its owner', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('habits.store'), habitPayload());

    $habit = Habit::firstWhere('title', 'Meditate');

    expect($habit)->not->toBeNull();
    expect($habit->frequency->value)->toBe('daily');
    $response->assertRedirect(route('habits.show', $habit));

    $update = $this->put(route('habits.update', $habit), [
        'title' => 'Evening meditation',
        'frequency' => 'weekly',
        'status' => 'paused',
    ]);

    $update->assertRedirect(route('habits.show', $habit));
    $this->assertDatabaseHas('habits', [
        'id' => $habit->id,
        'title' => 'Evening meditation',
        'frequency' => 'weekly',
        'status' => 'paused',
    ]);
});

test('habit validation rejects invalid input', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('habits.store'), habitPayload([
        'title' => '',
        'frequency' => 'monthly',
        'status' => 'unknown',
        'start_date' => '',
    ]));

    $response->assertInvalid(['title', 'frequency', 'status', 'start_date']);
    $this->assertDatabaseCount('habits', 0);
});

test('habit show page includes check-in history and streak stats', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $habit = Habit::factory()->for($user)->create([
        'start_date' => '2026-12-01',
    ]);
    foreach (['2026-12-17', '2026-12-16', '2026-12-01'] as $date) {
        HabitCheckIn::factory()->for($habit)->create(['date' => $date]);
    }
    $this->actingAs($user);

    $this->get(route('habits.show', $habit))
        ->assertInertia(fn (Assert $page) => $page
            ->component('habits/show')
            ->where('habit.checked_today', true)
            ->where('habit.current_streak', 2)
            ->where('habit.longest_streak', 2)
            ->where('habit.check_ins_this_week', 2)
            ->where('habit.total_check_ins', 3)
            ->has('habit.check_in_dates', 3));
});

test('weekly habits count consecutive weeks for streaks', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $habit = Habit::factory()->for($user)->weekly()->create([
        'start_date' => '2026-11-01',
    ]);
    foreach (['2026-12-17', '2026-12-15', '2026-12-10', '2026-11-20'] as $date) {
        HabitCheckIn::factory()->for($habit)->create(['date' => $date]);
    }

    expect($habit->fresh()->currentStreak())->toBe(2);
    expect($habit->fresh()->longestStreak())->toBe(2);
});

test('a habit check-in can be toggled for today and for a past date', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $habit = Habit::factory()->for($user)->create(['start_date' => '2026-12-01']);
    $this->actingAs($user)->from(route('habits.show', $habit));

    $this->post(route('habits.check-ins', $habit))
        ->assertRedirect(route('habits.show', $habit));
    $this->assertDatabaseHas('habit_check_ins', [
        'habit_id' => $habit->id,
        'date' => '2026-12-17',
    ]);

    $this->post(route('habits.check-ins', $habit), ['date' => '2026-12-15'])
        ->assertRedirect(route('habits.show', $habit));
    $this->assertDatabaseHas('habit_check_ins', [
        'habit_id' => $habit->id,
        'date' => '2026-12-15',
    ]);

    $this->post(route('habits.check-ins', $habit));
    $this->assertDatabaseMissing('habit_check_ins', [
        'habit_id' => $habit->id,
        'date' => '2026-12-17',
    ]);
});

test('habit check-in validation rejects future and pre-start dates', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $habit = Habit::factory()->for($user)->create(['start_date' => '2026-12-01']);
    $this->actingAs($user);

    $this->post(route('habits.check-ins', $habit), ['date' => '2026-12-18'])
        ->assertInvalid('date');
    $this->post(route('habits.check-ins', $habit), ['date' => '2026-11-30'])
        ->assertInvalid('date');

    $this->assertDatabaseCount('habit_check_ins', 0);
});

test('another user cannot check in to or modify a habit', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $habit = Habit::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->post(route('habits.check-ins', $habit))->assertForbidden();
    $this->get(route('habits.show', $habit))->assertForbidden();
    $this->put(route('habits.update', $habit), ['title' => 'Hacked'])->assertForbidden();
    $this->delete(route('habits.destroy', $habit))->assertForbidden();

    $this->assertDatabaseCount('habit_check_ins', 0);
    $this->assertDatabaseHas('habits', [
        'id' => $habit->id,
        'title' => $habit->title,
    ]);
});

test('restoring a soft deleted habit keeps its check-ins', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $habit = Habit::factory()->for($user)->create(['start_date' => '2026-12-01']);
    HabitCheckIn::factory()->for($habit)->create(['date' => '2026-12-17']);
    $this->actingAs($user)->from(route('habits.index'));

    $this->delete(route('habits.destroy', $habit))->assertRedirect(route('habits.index'));
    $this->assertSoftDeleted($habit);
    expect(HabitCheckIn::where('habit_id', $habit->id)->count())->toBe(1);

    $this->post(route('restore', ['resource' => 'habits', 'id' => $habit->id]))
        ->assertRedirect(route('habits.index'));

    $this->assertNotSoftDeleted($habit);
    expect(HabitCheckIn::where('habit_id', $habit->id)->count())->toBe(1);
});

test('guests cannot access habits', function () {
    $this->get(route('habits.index'))->assertRedirect(route('login'));
});

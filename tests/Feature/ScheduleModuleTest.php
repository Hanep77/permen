<?php

use App\Models\Schedule;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

function schedulePayload(array $overrides = []): array
{
    return [
        'title' => 'Deep work',
        'description' => 'Focus block',
        'location' => 'Office',
        'starts_at' => now()->addDay()->setTime(9, 0)->toDateTimeString(),
        'ends_at' => now()->addDay()->setTime(11, 0)->toDateTimeString(),
        'all_day' => false,
        'recurrence' => 'weekly',
        ...$overrides,
    ];
}

test('schedules index lists only current users schedules and filters by search and recurrence', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Schedule::factory()->for($user)->create(['title' => 'Morning workout', 'recurrence' => 'daily']);
    Schedule::factory()->for($user)->create(['title' => 'Weekly review', 'recurrence' => 'weekly']);
    Schedule::factory()->for($otherUser)->create(['title' => 'Morning foreign', 'recurrence' => 'daily']);
    $this->actingAs($user);

    $this->get(route('schedules.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('schedules/index')
            ->has('schedules.data', 2));

    $this->get(route('schedules.index', ['search' => 'Morning']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('schedules.data', 1)
            ->where('schedules.data.0.title', 'Morning workout')
            ->where('filters.search', 'Morning'));

    $this->get(route('schedules.index', ['recurrence' => 'weekly']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('schedules.data', 1)
            ->where('schedules.data.0.title', 'Weekly review')
            ->where('filters.recurrence', 'weekly'));
});

test('a schedule can be created and redirects to its show page', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('schedules.store'), schedulePayload());

    $schedule = Schedule::firstWhere('title', 'Deep work');

    expect($schedule)->not->toBeNull();
    expect($schedule->user_id)->toBe($user->id);
    expect($schedule->recurrence->value)->toBe('weekly');
    $response->assertRedirect(route('schedules.show', $schedule));
});

test('recurring schedules appear as expanded occurrences in the dashboard agenda', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    Schedule::factory()->for($user)->create([
        'title' => 'Weekly standup',
        'recurrence' => 'weekly',
        'starts_at' => Carbon::parse('2026-12-03 09:00:00'),
        'ends_at' => Carbon::parse('2026-12-03 09:30:00'),
    ]);
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcomingAgenda', 2)
            ->where('upcomingAgenda.0.title', 'Weekly standup')
            ->where('upcomingAgenda.1.title', 'Weekly standup'));
});

test('schedule update validates ends_at against the effective start time', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'starts_at' => Carbon::parse('2026-12-18 09:00:00'),
        'ends_at' => Carbon::parse('2026-12-18 10:00:00'),
    ]);
    $this->actingAs($user);

    $this->put(route('schedules.update', $schedule), [
        'ends_at' => '2026-12-18T08:00:00',
    ])->assertInvalid('ends_at');

    $this->put(route('schedules.update', $schedule), [
        'starts_at' => '2026-12-18T11:00:00',
    ])->assertInvalid('ends_at');

    $this->put(route('schedules.update', $schedule), [
        'ends_at' => null,
    ])->assertSessionHasNoErrors();
});

test('a schedule created from a drawer redirects back', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('schedules.store'), schedulePayload([
        'redirect' => 'back',
    ]));

    $response->assertRedirect();
    $this->assertDatabaseHas('schedules', [
        'user_id' => $user->id,
        'title' => 'Deep work',
    ]);
});

test('schedule validation rejects invalid input', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('schedules.store'), schedulePayload([
        'title' => '',
        'recurrence' => 'yearly',
        'ends_at' => now()->subDay()->toDateTimeString(),
    ]));

    $response->assertInvalid(['title', 'recurrence', 'ends_at']);
    $this->assertDatabaseCount('schedules', 0);
});

test('a schedule can be viewed and updated by its owner', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'title' => 'Original title',
        'recurrence' => 'none',
    ]);
    $this->actingAs($user);

    $this->get(route('schedules.show', $schedule))
        ->assertInertia(fn (Assert $page) => $page
            ->component('schedules/show')
            ->where('schedule.title', 'Original title'));

    $response = $this->put(route('schedules.update', $schedule), [
        'title' => 'Updated title',
        'recurrence' => 'monthly',
        'all_day' => true,
    ]);

    $response->assertRedirect(route('schedules.show', $schedule));
    $this->assertDatabaseHas('schedules', [
        'id' => $schedule->id,
        'title' => 'Updated title',
        'recurrence' => 'monthly',
        'all_day' => true,
    ]);
});

test('another user cannot view, update or delete a schedule', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $schedule = Schedule::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->get(route('schedules.show', $schedule))->assertForbidden();
    $this->put(route('schedules.update', $schedule), ['title' => 'Hacked'])->assertForbidden();
    $this->delete(route('schedules.destroy', $schedule))->assertForbidden();

    $this->assertDatabaseHas('schedules', [
        'id' => $schedule->id,
        'title' => $schedule->title,
    ]);
});

test('guests cannot access schedules', function () {
    $this->get(route('schedules.index'))->assertRedirect(route('login'));
});

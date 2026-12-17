<?php

use App\Models\Schedule;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

function recurrenceDates(Schedule $schedule, string $start, string $end): array
{
    return array_map(
        fn (Carbon $occurrence): string => $occurrence->toDateTimeString(),
        $schedule->occurrencesBetween(
            Carbon::parse($start),
            Carbon::parse($end),
        ),
    );
}

test('weekly recurrence can skip sunday', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'weekly',
        'recurrence_interval' => 1,
        'recurrence_days' => [1, 2, 3, 4, 5, 6],
        'starts_at' => Carbon::parse('2026-12-07 09:00:00'),
        'ends_at' => Carbon::parse('2026-12-07 10:00:00'),
    ]);

    $dates = recurrenceDates($schedule, '2026-12-07 00:00:00', '2026-12-13 23:59:59');

    expect($dates)->toBe([
        '2026-12-07 09:00:00',
        '2026-12-08 09:00:00',
        '2026-12-09 09:00:00',
        '2026-12-10 09:00:00',
        '2026-12-11 09:00:00',
        '2026-12-12 09:00:00',
    ]);
});

test('weekly recurrence supports multiple days and an interval', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'weekly',
        'recurrence_interval' => 2,
        'recurrence_days' => [1, 3, 5],
        'starts_at' => Carbon::parse('2026-12-07 09:00:00'),
    ]);

    $dates = recurrenceDates($schedule, '2026-12-07 00:00:00', '2026-12-27 23:59:59');

    expect($dates)->toBe([
        '2026-12-07 09:00:00',
        '2026-12-09 09:00:00',
        '2026-12-11 09:00:00',
        '2026-12-21 09:00:00',
        '2026-12-23 09:00:00',
        '2026-12-25 09:00:00',
    ]);
});

test('daily recurrence supports an interval and repeat until date', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'daily',
        'recurrence_interval' => 2,
        'recurrence_ends_at' => '2026-12-19',
        'starts_at' => Carbon::parse('2026-12-15 09:00:00'),
    ]);

    $dates = recurrenceDates($schedule, '2026-12-14 00:00:00', '2026-12-25 23:59:59');

    expect($dates)->toBe([
        '2026-12-15 09:00:00',
        '2026-12-17 09:00:00',
        '2026-12-19 09:00:00',
    ]);
});

test('monthly recurrence supports last day and skips months without the chosen day', function () {
    $user = User::factory()->create();
    $lastDaySchedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'monthly',
        'recurrence_interval' => 1,
        'recurrence_month_day' => -1,
        'starts_at' => Carbon::parse('2027-01-15 09:00:00'),
    ]);
    $day31Schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'monthly',
        'recurrence_interval' => 1,
        'recurrence_month_day' => 31,
        'starts_at' => Carbon::parse('2027-01-31 09:00:00'),
    ]);

    expect(recurrenceDates($lastDaySchedule, '2027-01-01 00:00:00', '2027-04-05 23:59:59'))
        ->toBe([
            '2027-01-31 09:00:00',
            '2027-02-28 09:00:00',
            '2027-03-31 09:00:00',
        ]);

    expect(recurrenceDates($day31Schedule, '2027-01-01 00:00:00', '2027-04-01 23:59:59'))
        ->toBe([
            '2027-01-31 09:00:00',
            '2027-03-31 09:00:00',
        ]);
});

test('recurrence summary describes the configured rule', function () {
    $user = User::factory()->create();
    $weekly = Schedule::factory()->for($user)->create([
        'recurrence' => 'weekly',
        'recurrence_interval' => 2,
        'recurrence_days' => [1, 3, 5],
        'starts_at' => Carbon::parse('2026-12-07 09:00:00'),
    ]);
    $monthly = Schedule::factory()->for($user)->create([
        'recurrence' => 'monthly',
        'recurrence_month_day' => -1,
        'starts_at' => Carbon::parse('2026-12-07 09:00:00'),
    ]);

    expect($weekly->recurrenceSummary())->toBe('Every 2 weeks on Mon, Wed & Fri');
    expect($monthly->recurrenceSummary())->toBe('Monthly on the last day');
});

test('schedule exceptions skip occurrences in calendar and can be managed over http', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'daily',
        'recurrence_interval' => 1,
        'recurrence_ends_at' => '2026-12-17',
        'starts_at' => Carbon::parse('2026-12-15 09:00:00'),
    ]);
    $this->actingAs($user);

    $this->post(route('schedules.exceptions.store', $schedule), [
        'date' => '2026-12-16',
    ])->assertRedirect();

    $this->assertDatabaseHas('schedule_exceptions', [
        'schedule_id' => $schedule->id,
        'date' => '2026-12-16',
    ]);

    expect(recurrenceDates($schedule->fresh(), '2026-12-14 00:00:00', '2026-12-18 23:59:59'))
        ->toBe([
            '2026-12-15 09:00:00',
            '2026-12-17 09:00:00',
        ]);

    $this->get(route('calendar.index', ['month' => '2026-12']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 2)
            ->where('items.0.date', '2026-12-15')
            ->where('items.1.date', '2026-12-17'));

    $this->post(route('schedules.exceptions.store', $schedule), [
        'date' => '2026-12-16',
    ])->assertInvalid('date');

    $exception = $schedule->exceptions()->firstOrFail();

    $this->delete(route('schedules.exceptions.destroy', [$schedule, $exception]))
        ->assertRedirect();

    $this->assertDatabaseMissing('schedule_exceptions', [
        'id' => $exception->id,
    ]);

    $this->actingAs($otherUser)
        ->post(route('schedules.exceptions.store', $schedule), [
            'date' => '2026-12-17',
        ])
        ->assertForbidden();
});

test('schedule exception dates must be within the schedule range', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'daily',
        'recurrence_ends_at' => '2026-12-20',
        'starts_at' => Carbon::parse('2026-12-15 09:00:00'),
    ]);
    $this->actingAs($user);

    $this->post(route('schedules.exceptions.store', $schedule), [
        'date' => '2026-12-14',
    ])->assertInvalid('date');

    $this->post(route('schedules.exceptions.store', $schedule), [
        'date' => '2026-12-21',
    ])->assertInvalid('date');

    $this->assertDatabaseCount('schedule_exceptions', 0);
});

test('schedule recurrence configuration can be stored and validated', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('schedules.store'), [
        'title' => 'Gym plan',
        'description' => null,
        'location' => null,
        'starts_at' => '2026-12-07T09:00:00',
        'ends_at' => '2026-12-07T10:00:00',
        'all_day' => false,
        'recurrence' => 'weekly',
        'recurrence_interval' => 2,
        'recurrence_days' => [1, 3, 5],
        'recurrence_month_day' => null,
        'recurrence_ends_at' => '2027-01-31',
    ]);

    $schedule = Schedule::firstWhere('title', 'Gym plan');

    expect($schedule)->not->toBeNull();
    expect($schedule->recurrence_interval)->toBe(2);
    expect($schedule->recurrence_days)->toBe([1, 3, 5]);
    expect($schedule->recurrence_ends_at?->toDateString())->toBe('2027-01-31');
    $response->assertRedirect(route('schedules.show', $schedule));

    $this->post(route('schedules.store'), [
        'title' => 'Invalid recurrence',
        'starts_at' => '2026-12-07T09:00:00',
        'recurrence' => 'monthly',
        'recurrence_interval' => 0,
        'recurrence_days' => [0, 8],
        'recurrence_month_day' => 32,
        'recurrence_ends_at' => '2026-12-01',
    ])->assertInvalid([
        'recurrence_interval',
        'recurrence_days.0',
        'recurrence_days.1',
        'recurrence_month_day',
        'recurrence_ends_at',
    ]);

    $this->get(route('schedules.show', $schedule))
        ->assertInertia(fn (Assert $page) => $page
            ->component('schedules/show')
            ->where('recurrenceSummary', 'Every 2 weeks on Mon, Wed & Fri')
            ->has('schedule.exceptions', 0));
});

test('changing recurrence away from a type clears irrelevant configuration', function () {
    $user = User::factory()->create();
    $schedule = Schedule::factory()->for($user)->create([
        'recurrence' => 'weekly',
        'recurrence_interval' => 3,
        'recurrence_days' => [1, 3],
        'starts_at' => Carbon::parse('2026-12-07 09:00:00'),
    ]);
    $this->actingAs($user);

    $this->put(route('schedules.update', $schedule), [
        'recurrence' => 'daily',
        'recurrence_interval' => 2,
        'recurrence_days' => [1, 3],
        'recurrence_month_day' => 15,
    ])->assertRedirect(route('schedules.show', $schedule));

    $schedule->refresh();

    expect($schedule->recurrence->value)->toBe('daily');
    expect($schedule->recurrence_interval)->toBe(2);
    expect($schedule->recurrence_days)->toBeNull();
    expect($schedule->recurrence_month_day)->toBeNull();
});

<?php

use App\Models\Event;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

test('calendar shows current users schedules, events and todo due dates for the month', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Schedule::factory()->for($user)->create([
        'title' => 'Weekly standup',
        'recurrence' => 'weekly',
        'starts_at' => Carbon::parse('2026-12-03 09:00:00'),
        'ends_at' => Carbon::parse('2026-12-03 09:30:00'),
    ]);
    Event::factory()->for($user)->create([
        'title' => 'Team dinner',
        'starts_at' => Carbon::parse('2026-12-10 18:00:00'),
        'ends_at' => Carbon::parse('2026-12-10 20:00:00'),
    ]);
    Todo::factory()->for($user)->create([
        'title' => 'Pay bills',
        'due_date' => Carbon::parse('2026-12-15 00:00:00'),
    ]);
    Todo::factory()->for($user)->create([
        'title' => 'No due date',
        'due_date' => null,
    ]);
    Schedule::factory()->for($otherUser)->create([
        'title' => 'Foreign schedule',
        'recurrence' => 'daily',
        'starts_at' => Carbon::parse('2026-12-01 09:00:00'),
    ]);
    Event::factory()->for($otherUser)->create([
        'title' => 'Foreign event',
        'starts_at' => Carbon::parse('2026-12-10 18:00:00'),
    ]);
    Todo::factory()->for($otherUser)->create([
        'title' => 'Foreign todo',
        'due_date' => Carbon::parse('2026-12-15 00:00:00'),
    ]);
    $this->actingAs($user);

    $this->get(route('calendar.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('calendar/index')
            ->where('month', '2026-12')
            ->where('prevMonth', '2026-11')
            ->where('nextMonth', '2027-01')
            ->where('gridStart', '2026-11-30')
            ->where('gridEnd', '2027-01-03')
            ->where('today', '2026-12-17')
            ->has('items', 7)
            ->where('items.0.type', 'schedule')
            ->where('items.0.title', 'Weekly standup')
            ->where('items.0.date', '2026-12-03')
            ->where('items.0.end_date', '2026-12-03')
            ->where(
                'items.0.ends_at',
                Carbon::parse('2026-12-03 09:30:00')->toIso8601String(),
            )
            ->where('items.1.date', '2026-12-10')
            ->where('items.2.type', 'event')
            ->where('items.2.title', 'Team dinner')
            ->where('items.3.type', 'todo')
            ->where('items.3.title', 'Pay bills')
            ->where('items.4.date', '2026-12-17')
            ->where('items.6.date', '2026-12-31'));
});

test('calendar includes multi-day events overlapping the month grid before their end date', function () {
    $this->travelTo(Carbon::parse('2027-01-15 10:00:00'));

    $user = User::factory()->create();
    Event::factory()->for($user)->create([
        'title' => 'Winter break',
        'all_day' => true,
        'starts_at' => Carbon::parse('2026-12-20 00:00:00'),
        'ends_at' => Carbon::parse('2027-01-02 23:59:59'),
    ]);
    $this->actingAs($user);

    $this->get(route('calendar.index', ['month' => '2027-01']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('month', '2027-01')
            ->has('items', 1)
            ->where('items.0.title', 'Winter break')
            ->where('items.0.date', '2026-12-20')
            ->where('items.0.end_date', '2027-01-02'));
});

test('calendar queries items just outside the visible grid for timezone offsets', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    Event::factory()->for($user)->create([
        'title' => 'Boundary event',
        'starts_at' => Carbon::parse('2026-11-29 18:00:00'),
        'ends_at' => Carbon::parse('2026-11-29 19:00:00'),
    ]);
    $this->actingAs($user);

    $this->get(route('calendar.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('gridStart', '2026-11-30')
            ->has('items', 1)
            ->where('items.0.title', 'Boundary event'));
});

test('calendar accepts a month query parameter and falls back to the current month when invalid', function () {
    $this->travelTo(Carbon::parse('2026-12-17 10:00:00'));

    $user = User::factory()->create();
    $this->actingAs($user);

    $this->get(route('calendar.index', ['month' => '2026-11']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('month', '2026-11')
            ->where('prevMonth', '2026-10')
            ->where('nextMonth', '2026-12')
            ->has('items', 0));

    $this->get(route('calendar.index', ['month' => 'not-a-month']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('month', '2026-12'));

    $this->get(route('calendar.index', ['month' => '0000-01']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('month', '2026-12'));
});

test('guests cannot view the calendar', function () {
    $this->get(route('calendar.index'))->assertRedirect(route('login'));
});

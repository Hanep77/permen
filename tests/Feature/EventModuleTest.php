<?php

use App\Models\Event;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

function eventPayload(array $overrides = []): array
{
    return [
        'title' => 'Team meetup',
        'description' => 'Monthly catch up',
        'location' => 'Downtown',
        'url' => 'https://example.com/meetup',
        'starts_at' => now()->addDay()->setTime(18, 0)->toDateTimeString(),
        'ends_at' => now()->addDay()->setTime(20, 0)->toDateTimeString(),
        'all_day' => false,
        ...$overrides,
    ];
}

test('events index lists only current users events and filters by search and when', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Event::factory()->for($user)->create(['title' => 'Upcoming concert']);
    Event::factory()->for($user)->past()->create(['title' => 'Past workshop']);
    Event::factory()->for($otherUser)->create(['title' => 'Foreign concert']);
    $this->actingAs($user);

    $this->get(route('events.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('events/index')
            ->has('events.data', 2));

    $this->get(route('events.index', ['search' => 'concert']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.title', 'Upcoming concert'));

    $this->get(route('events.index', ['when' => 'past']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.title', 'Past workshop'));

    $this->get(route('events.index', ['when' => 'upcoming']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.title', 'Upcoming concert'));
});

test('all-day events without an end time stay upcoming for their whole day', function () {
    $this->travelTo(Carbon::parse('2026-12-17 15:00:00'));

    $user = User::factory()->create();
    Event::factory()->for($user)->create([
        'title' => 'Holiday',
        'all_day' => true,
        'starts_at' => Carbon::parse('2026-12-17 00:00:00'),
        'ends_at' => null,
    ]);
    $this->actingAs($user);

    $this->get(route('events.index', ['when' => 'upcoming']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.title', 'Holiday')
            ->where('events.data.0.is_past', false));

    $this->get(route('events.index', ['when' => 'past']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 0));

    $this->travelTo(Carbon::parse('2026-12-18 00:01:00'));

    $this->get(route('events.index', ['when' => 'past']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 1)
            ->where('events.data.0.is_past', true));

    $this->get(route('events.index', ['when' => 'upcoming']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('events.data', 0));
});

test('event update validates ends_at against the effective start time', function () {
    $user = User::factory()->create();
    $event = Event::factory()->for($user)->create([
        'starts_at' => Carbon::parse('2026-12-18 09:00:00'),
        'ends_at' => Carbon::parse('2026-12-18 10:00:00'),
    ]);
    $this->actingAs($user);

    $this->put(route('events.update', $event), [
        'ends_at' => '2026-12-18T08:00:00',
    ])->assertInvalid('ends_at');

    $this->put(route('events.update', $event), [
        'starts_at' => '2026-12-18T11:00:00',
    ])->assertInvalid('ends_at');

    $this->put(route('events.update', $event), [
        'ends_at' => null,
    ])->assertSessionHasNoErrors();
});

test('an event can be created and redirects to its show page', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('events.store'), eventPayload(['all_day' => true]));

    $event = Event::firstWhere('title', 'Team meetup');

    expect($event)->not->toBeNull();
    expect($event->user_id)->toBe($user->id);
    expect($event->all_day)->toBeTrue();
    $response->assertRedirect(route('events.show', $event));
});

test('event validation rejects invalid input', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('events.store'), eventPayload([
        'title' => '',
        'url' => 'not-a-url',
        'ends_at' => now()->subDay()->toDateTimeString(),
    ]));

    $response->assertInvalid(['title', 'url', 'ends_at']);
    $this->assertDatabaseCount('events', 0);
});

test('an event can be viewed and updated by its owner', function () {
    $user = User::factory()->create();
    $event = Event::factory()->for($user)->create([
        'title' => 'Original event',
        'location' => 'Old place',
    ]);
    $this->actingAs($user);

    $this->get(route('events.show', $event))
        ->assertInertia(fn (Assert $page) => $page
            ->component('events/show')
            ->where('event.title', 'Original event'));

    $response = $this->put(route('events.update', $event), [
        'title' => 'Updated event',
        'location' => 'New place',
    ]);

    $response->assertRedirect(route('events.show', $event));
    $this->assertDatabaseHas('events', [
        'id' => $event->id,
        'title' => 'Updated event',
        'location' => 'New place',
    ]);
});

test('another user cannot view, update or delete an event', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $event = Event::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->get(route('events.show', $event))->assertForbidden();
    $this->put(route('events.update', $event), ['title' => 'Hacked'])->assertForbidden();
    $this->delete(route('events.destroy', $event))->assertForbidden();

    $this->assertDatabaseHas('events', [
        'id' => $event->id,
        'title' => $event->title,
    ]);
});

test('guests cannot access events', function () {
    $this->get(route('events.index'))->assertRedirect(route('login'));
});

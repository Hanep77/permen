<?php

use App\Models\JournalEntry;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function journalPayload(array $overrides = []): array
{
    return [
        'entry_date' => now()->toDateString(),
        'title' => 'Morning pages',
        'content' => 'Today I felt focused and calm.',
        'mood' => 'good',
        ...$overrides,
    ];
}

test('journal index lists current users entries newest first and filters by search and mood', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    JournalEntry::factory()->for($user)->create([
        'entry_date' => now()->subDay()->toDateString(),
        'title' => 'Older entry',
        'content' => 'Routine day',
        'mood' => 'neutral',
    ]);
    JournalEntry::factory()->for($user)->create([
        'entry_date' => now()->toDateString(),
        'title' => 'Gratitude list',
        'content' => 'Grateful for family',
        'mood' => 'great',
    ]);
    JournalEntry::factory()->for($otherUser)->create([
        'title' => 'Foreign gratitude',
        'mood' => 'great',
    ]);
    $this->actingAs($user);

    $this->get(route('journal.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('journal/index')
            ->has('entries.data', 2)
            ->where('entries.data.0.title', 'Gratitude list'));

    $this->get(route('journal.index', ['search' => 'family']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries.data', 1)
            ->where('entries.data.0.title', 'Gratitude list'));

    $this->get(route('journal.index', ['mood' => 'neutral']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries.data', 1)
            ->where('entries.data.0.title', 'Older entry')
            ->where('filters.mood', 'neutral'));
});

test('a journal entry can be created and redirects to its show page', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('journal.store'), journalPayload());

    $entry = JournalEntry::firstWhere('title', 'Morning pages');

    expect($entry)->not->toBeNull();
    expect($entry->user_id)->toBe($user->id);
    expect($entry->mood->value)->toBe('good');
    $response->assertRedirect(route('journal.show', $entry));
});

test('journal validation rejects invalid input', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('journal.store'), journalPayload([
        'entry_date' => '',
        'title' => '',
        'content' => '',
        'mood' => 'ecstatic',
    ]));

    $response->assertInvalid(['entry_date', 'title', 'content', 'mood']);
    $this->assertDatabaseCount('journal_entries', 0);
});

test('a journal entry can be viewed and updated by its owner', function () {
    $user = User::factory()->create();
    $entry = JournalEntry::factory()->for($user)->create([
        'title' => 'Original entry',
        'mood' => 'low',
    ]);
    $this->actingAs($user);

    $this->get(route('journal.show', $entry))
        ->assertInertia(fn (Assert $page) => $page
            ->component('journal/show')
            ->where('entry.title', 'Original entry'));

    $response = $this->put(route('journal.update', $entry), [
        'title' => 'Updated entry',
        'mood' => null,
    ]);

    $response->assertRedirect(route('journal.show', $entry));
    $this->assertDatabaseHas('journal_entries', [
        'id' => $entry->id,
        'title' => 'Updated entry',
        'mood' => null,
    ]);
});

test('another user cannot view, update or delete a journal entry', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $entry = JournalEntry::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->get(route('journal.show', $entry))->assertForbidden();
    $this->put(route('journal.update', $entry), ['title' => 'Hacked'])->assertForbidden();
    $this->delete(route('journal.destroy', $entry))->assertForbidden();

    $this->assertDatabaseHas('journal_entries', [
        'id' => $entry->id,
        'title' => $entry->title,
    ]);
});

test('guests cannot access journal entries', function () {
    $this->get(route('journal.index'))->assertRedirect(route('login'));
});

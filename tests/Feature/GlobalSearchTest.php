<?php

use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\JournalEntry;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Person;
use App\Models\PersonContact;
use App\Models\Project;
use App\Models\QuestionBank;
use App\Models\Resource;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\Transaction;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('global search returns matching records across all modules for the current user', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Goal::factory()->for($user)->create(['title' => 'Laravel mastery']);
    Project::factory()->for($user)->create(['title' => 'Laravel app']);
    Todo::factory()->for($user)->create(['title' => 'Read Laravel docs']);
    LearningItem::factory()->for($user)->create(['title' => 'Laravel course']);
    Note::factory()->for($user)->create(['title' => 'Laravel tips', 'content' => 'Notes about Laravel']);
    Resource::factory()->for($user)->create(['title' => 'Laravel reference']);
    Opportunity::factory()->for($user)->create(['title' => 'Laravel consulting']);
    Schedule::factory()->for($user)->create(['title' => 'Laravel study block']);
    Event::factory()->for($user)->create(['title' => 'Laravel meetup']);
    JournalEntry::factory()->for($user)->create(['title' => 'Laravel reflections']);
    Habit::factory()->for($user)->create(['title' => 'Laravel daily practice']);
    QuestionBank::factory()->for($user)->create(['title' => 'Laravel question bank']);
    Transaction::factory()->for($user)->create(['title' => 'Laravel course fee']);
    Person::factory()->for($user)->create(['name' => 'Laravel mentor']);
    Goal::factory()->for($otherUser)->create(['title' => 'Laravel secret']);
    $this->actingAs($user);

    $this->get(route('search.index', ['q' => 'Laravel']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('search/index')
            ->where('query', 'Laravel')
            ->has('groups', 14)
            ->where('groups.0.items.0.title', 'Laravel mastery')
            ->where('groups.1.items.0.title', 'Laravel app')
            ->where('groups.2.items.0.title', 'Read Laravel docs')
            ->where('groups.3.items.0.title', 'Laravel course')
            ->where('groups.4.items.0.title', 'Laravel tips')
            ->where('groups.5.items.0.title', 'Laravel reference')
            ->where('groups.6.items.0.title', 'Laravel consulting')
            ->where('groups.7.items.0.title', 'Laravel study block')
            ->where('groups.8.items.0.title', 'Laravel meetup')
            ->where('groups.9.items.0.title', 'Laravel reflections')
            ->where('groups.10.items.0.title', 'Laravel daily practice')
            ->where('groups.11.items.0.title', 'Laravel question bank')
            ->where('groups.12.items.0.title', 'Laravel course fee')
            ->where('groups.13.items.0.title', 'Laravel mentor')
            ->has('groups.6.items', 1));
});

test('global search matches journal content and schedule locations', function () {
    $user = User::factory()->create();
    JournalEntry::factory()->for($user)->create(['title' => 'Weekly review', 'content' => 'Discussed quarterly budget planning']);
    Schedule::factory()->for($user)->create(['title' => 'Deep work', 'location' => 'Budget room']);
    $this->actingAs($user);

    $this->get(route('search.index', ['q' => 'budget']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.7.items.0.title', 'Deep work')
            ->where('groups.9.items.0.title', 'Weekly review'));
});

test('global search matches note content', function () {
    $user = User::factory()->create();
    Note::factory()->for($user)->create(['title' => 'Weekly review', 'content' => 'Discussed quarterly budget planning']);
    $this->actingAs($user);

    $this->get(route('search.index', ['q' => 'budget']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.4.items.0.title', 'Weekly review'));
});

test('global search matches people by dynamic contact details', function () {
    $user = User::factory()->create();
    $person = Person::factory()->for($user)->create(['name' => 'Jane Doe']);
    PersonContact::factory()->for($person)->create([
        'label' => 'Instagram',
        'value' => '@janedoe',
    ]);
    $this->actingAs($user);

    $this->get(route('search.index', ['q' => 'janedoe']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.13.items.0.title', 'Jane Doe'));
});

test('global search returns empty groups for queries shorter than two characters', function () {
    $user = User::factory()->create();
    Goal::factory()->for($user)->create(['title' => 'A goal']);
    $this->actingAs($user);

    $this->get(route('search.index', ['q' => 'a']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('query', 'a')
            ->has('groups', 0));
});

test('guests cannot use global search', function () {
    $this->get(route('search.index', ['q' => 'test']))->assertRedirect(route('login'));
});

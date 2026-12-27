<?php

use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\InboxItem;
use App\Models\InboxReportState;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Person;
use App\Models\Project;
use App\Models\Todo;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;

test('inbox generates briefing reports from current users data', function () {
    $this->travelTo(Carbon::parse('2026-12-19 10:00:00'));

    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $todo = Todo::factory()->for($user)->create([
        'title' => 'Send report',
        'status' => 'todo',
        'priority' => 'high',
        'due_date' => '2026-12-18 09:00:00',
    ]);
    Todo::factory()->for($otherUser)->create([
        'title' => 'Foreign overdue todo',
        'status' => 'todo',
        'due_date' => '2026-12-18 09:00:00',
    ]);
    $goal = Goal::factory()->for($user)->create([
        'title' => 'Launch side project',
        'status' => 'active',
        'target_date' => '2026-12-22',
    ]);
    $project = Project::factory()->for($user)->create([
        'title' => 'Build portfolio',
        'status' => 'active',
        'target_date' => '2026-12-24',
    ]);
    Habit::factory()->for($user)->create([
        'title' => 'Morning run',
        'status' => 'active',
        'frequency' => 'daily',
        'start_date' => '2026-12-01',
    ]);
    Event::factory()->for($user)->create([
        'title' => 'Team meeting',
        'starts_at' => '2026-12-19 15:00:00',
    ]);
    Transaction::factory()->for($user)->income()->create([
        'amount' => '1000.00',
        'transaction_date' => '2026-12-10',
    ]);
    Transaction::factory()->for($user)->expense()->create([
        'amount' => '200.00',
        'transaction_date' => '2026-12-11',
    ]);
    $person = Person::factory()->for($user)->create([
        'name' => 'Jane Doe',
        'last_contacted_at' => '2026-10-01',
    ]);
    $opportunity = Opportunity::factory()->for($user)->create([
        'title' => 'Conference talk',
        'status' => 'persuing',
        'due_date' => '2026-12-20 12:00:00',
    ]);
    $this->actingAs($user);

    $this->get(route('inbox.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('inbox/index')
            ->where('reportCounts.all', 9)
            ->where('reportCounts.unread', 9)
            ->where('reports', function ($reports) use ($todo, $goal, $project, $person, $opportunity): bool {
                $keys = $reports->pluck('key');

                return $reports->count() === 9
                    && $keys->contains('briefing:2026-12-19')
                    && $keys->contains('todo:'.$todo->id.':overdue:2026-12-18')
                    && $keys->contains('goal:'.$goal->id.':deadline:2026-12-22')
                    && $keys->contains('project:'.$project->id.':deadline:2026-12-24')
                    && $keys->contains('habits:2026-12-19')
                    && $keys->contains('calendar:2026-12-19')
                    && $keys->contains('finance:2026-12')
                    && $keys->contains('person:'.$person->id.':followup:2026-10-01')
                    && $keys->contains('opportunity:'.$opportunity->id.':due:2026-12-20')
                    && ! $keys->contains('todo:'.Todo::where('title', 'Foreign overdue todo')->value('id').':overdue')
                    && str_contains(
                        (string) $reports->firstWhere('key', 'finance:2026-12')['body'],
                        'Income Rp 1.000 · Expenses Rp 200 · Balance Rp 800.',
                    )
                    && str_contains(
                        (string) $reports->firstWhere('key', 'todo:'.$todo->id.':overdue:2026-12-18')['occurred_at'],
                        'T',
                    );
            }));
});

test('report states mark reports read archived and filter the briefing', function () {
    $this->travelTo(Carbon::parse('2026-12-19 10:00:00'));

    $user = User::factory()->create();
    $todo = Todo::factory()->for($user)->create([
        'status' => 'todo',
        'due_date' => '2026-12-18 09:00:00',
    ]);
    $key = 'todo:'.$todo->id.':overdue:2026-12-18';
    $this->actingAs($user);

    $this->from(route('inbox.index'))
        ->post(route('inbox.reports.state'), ['key' => $key, 'read' => true])
        ->assertRedirect(route('inbox.index'));

    $state = InboxReportState::firstWhere('report_key', $key);
    expect($state)->not->toBeNull();
    expect($state->read_at)->not->toBeNull();
    expect($state->archived_at)->toBeNull();

    $this->get(route('inbox.index', ['report_filter' => 'unread']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reports', fn ($reports): bool => ! $reports->pluck('key')->contains($key)));

    $this->get(route('inbox.index', ['report_filter' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reports', function ($reports) use ($key): bool {
                $report = $reports->firstWhere('key', $key);

                return $report !== null && $report['is_read'] === true;
            }));

    $this->from(route('inbox.index'))
        ->post(route('inbox.reports.state'), ['key' => $key, 'archived' => true])
        ->assertRedirect(route('inbox.index'));

    $state->refresh();
    expect($state->archived_at)->not->toBeNull();
    expect($state->read_at)->not->toBeNull();

    $this->get(route('inbox.index', ['report_filter' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reports', fn ($reports): bool => ! $reports->pluck('key')->contains($key)));

    $this->get(route('inbox.index', ['report_filter' => 'archived']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('reports', function ($reports) use ($key): bool {
                $report = $reports->firstWhere('key', $key);

                return $report !== null && $report['is_archived'] === true;
            }));

    $this->from(route('inbox.index'))
        ->post(route('inbox.reports.state'), ['key' => $key, 'archived' => false, 'read' => false])
        ->assertRedirect(route('inbox.index'));

    $state->refresh();
    expect($state->archived_at)->toBeNull();
    expect($state->read_at)->toBeNull();
});

test('inbox captures can be created updated processed and reopened', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->from(route('inbox.index'));

    $this->post(route('inbox.items.store'), [
        'title' => 'Buy groceries',
        'content' => 'Milk and bread',
        'redirect' => 'back',
    ])->assertRedirect(route('inbox.index'));

    $item = InboxItem::firstWhere('title', 'Buy groceries');

    expect($item)->not->toBeNull();
    expect($item->status->value)->toBe('unread');

    $this->put(route('inbox.items.update', $item), [
        'title' => 'Buy groceries for dinner',
        'content' => 'Milk, bread, and pasta',
    ])->assertRedirect(route('inbox.items.show', $item));

    $this->assertDatabaseHas('inbox_items', [
        'id' => $item->id,
        'title' => 'Buy groceries for dinner',
    ]);

    $this->from(route('inbox.items.show', $item))
        ->post(route('inbox.items.process', $item))
        ->assertRedirect(route('inbox.items.show', $item));

    $item->refresh();
    expect($item->status->value)->toBe('processed');
    expect($item->processed_at)->not->toBeNull();

    $this->from(route('inbox.items.show', $item))
        ->post(route('inbox.items.reopen', $item))
        ->assertRedirect(route('inbox.items.show', $item));

    $item->refresh();
    expect($item->status->value)->toBe('unread');
    expect($item->processed_at)->toBeNull();
});

test('inbox captures can be filtered by search and status', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $unread = InboxItem::factory()->for($user)->create(['title' => 'Buy milk']);
    $processed = InboxItem::factory()->for($user)->processed()->create(['title' => 'Call mom']);
    InboxItem::factory()->for($otherUser)->create(['title' => 'Buy secret']);
    $this->actingAs($user);

    $this->get(route('inbox.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('inbox/index')
            ->has('items.data', 1)
            ->where('items.data.0.title', 'Buy milk'));

    $this->get(route('inbox.index', ['status' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items.data', 2));

    $this->get(route('inbox.index', ['status' => 'processed']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items.data', 1)
            ->where('items.data.0.title', 'Call mom'));

    $this->get(route('inbox.index', ['status' => 'all', 'search' => 'milk']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items.data', 1)
            ->where('items.data.0.id', $unread->id));

    expect($processed->status->value)->toBe('processed');
});

test('inbox lists the newest reports and captures first', function () {
    $user = User::factory()->create();

    $this->travelTo(Carbon::parse('2026-12-18 10:00:00'));
    $older = InboxItem::factory()->for($user)->create(['title' => 'Older capture']);

    $this->travelTo(Carbon::parse('2026-12-19 10:00:00'));
    $newer = InboxItem::factory()->for($user)->create(['title' => 'Newer capture']);
    $this->actingAs($user);

    $this->get(route('inbox.index', ['status' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('items.data.0.id', $newer->id)
            ->where('items.data.1.id', $older->id)
            ->where('reports', function ($reports): bool {
                $occurredAt = $reports->pluck('occurred_at')->filter()->values()->all();
                $sorted = $occurredAt;
                rsort($sorted);

                return $occurredAt === $sorted;
            }));
});

test('inbox captures can be converted to todos and notes', function () {
    $this->travelTo(Carbon::parse('2026-12-19 10:00:00'));

    $user = User::factory()->create();
    $todoItem = InboxItem::factory()->for($user)->create([
        'title' => 'Plan trip',
        'content' => 'Book flights and hotel',
    ]);
    $noteItem = InboxItem::factory()->for($user)->create([
        'title' => 'Book ideas',
        'content' => null,
    ]);
    $this->actingAs($user);

    $this->post(route('inbox.items.convert', $todoItem), ['target' => 'todo'])
        ->assertRedirect(route('todos.show', Todo::firstWhere('title', 'Plan trip')));

    $todo = Todo::firstWhere('title', 'Plan trip');
    $todoItem->refresh();

    expect($todo)->not->toBeNull();
    expect($todo->user_id)->toBe($user->id);
    expect($todo->description)->toBe('Book flights and hotel');
    expect($todo->status->value)->toBe('todo');
    expect($todo->due_date?->toDateTimeString())->toBe('2026-12-19 23:59:59');
    expect($todoItem->status->value)->toBe('processed');
    expect($todoItem->converted_to)->toBe('todo');
    expect($todoItem->converted_id)->toBe($todo->id);

    $this->post(route('inbox.items.convert', $noteItem), ['target' => 'note'])
        ->assertRedirect(route('notes.show', Note::firstWhere('title', 'Book ideas')));

    $note = Note::firstWhere('title', 'Book ideas');
    $noteItem->refresh();

    expect($note)->not->toBeNull();
    expect($note->content)->toBe('Book ideas');
    expect($noteItem->status->value)->toBe('processed');
    expect($noteItem->converted_to)->toBe('note');

    $this->from(route('inbox.items.show', $todoItem))
        ->post(route('inbox.items.convert', $todoItem), ['target' => 'note'])
        ->assertRedirect(route('inbox.items.show', $todoItem));

    expect(Note::where('title', 'Plan trip')->count())->toBe(0);
});

test('inbox capture and conversion validation rejects invalid input', function () {
    $user = User::factory()->create();
    $item = InboxItem::factory()->for($user)->create();
    $this->actingAs($user);

    $this->post(route('inbox.items.store'), [
        'title' => '',
    ])->assertInvalid('title');

    $this->post(route('inbox.items.convert', $item), [
        'target' => 'event',
    ])->assertInvalid('target');

    $this->assertDatabaseCount('todos', 0);
    $this->assertDatabaseCount('notes', 0);
});

test('deleting an inbox capture soft deletes it and undo restores it', function () {
    $user = User::factory()->create();
    $item = InboxItem::factory()->for($user)->create();
    $this->actingAs($user)->from(route('inbox.index'));

    $this->delete(route('inbox.items.destroy', $item))
        ->assertRedirect(route('inbox.index'));

    $this->assertSoftDeleted($item);

    $undoUrl = session('inertia.flash_data.toast.action.url');

    $this->post($undoUrl)->assertRedirect(route('inbox.index'));

    $this->assertNotSoftDeleted($item);
});

test('another user cannot view modify convert or delete an inbox capture', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $item = InboxItem::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->get(route('inbox.items.show', $item))->assertForbidden();
    $this->put(route('inbox.items.update', $item), ['title' => 'Hacked'])->assertForbidden();
    $this->post(route('inbox.items.process', $item))->assertForbidden();
    $this->post(route('inbox.items.reopen', $item))->assertForbidden();
    $this->post(route('inbox.items.convert', $item), ['target' => 'todo'])->assertForbidden();
    $this->delete(route('inbox.items.destroy', $item))->assertForbidden();

    $this->assertDatabaseHas('inbox_items', [
        'id' => $item->id,
        'title' => $item->title,
    ]);
    $this->assertDatabaseCount('todos', 0);
});

test('sidebar shares the unread inbox badge count', function () {
    $this->travelTo(Carbon::parse('2026-12-19 10:00:00'));

    $user = User::factory()->create();
    InboxItem::factory()->for($user)->create();
    InboxItem::factory()->for($user)->processed()->create();
    $todo = Todo::factory()->for($user)->create([
        'status' => 'todo',
        'due_date' => '2026-12-18 09:00:00',
    ]);
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('inbox.unread_count', 3));

    $this->from(route('inbox.index'))
        ->post(route('inbox.reports.state'), [
            'key' => 'todo:'.$todo->id.':overdue:2026-12-18',
            'read' => true,
        ])
        ->assertRedirect(route('inbox.index'));

    $this->get(route('inbox.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('inbox.unread_count', 2));
});

test('sidebar inbox badge caches report keys and invalidates them on data changes', function () {
    $this->travelTo(Carbon::parse('2026-12-19 10:00:00'));

    $user = User::factory()->create();
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('inbox.unread_count', 1));

    expect(Cache::has('inbox:report-keys:'.$user->id))->toBeTrue();

    Todo::factory()->for($user)->create([
        'status' => 'todo',
        'due_date' => '2026-12-18 09:00:00',
    ]);

    expect(Cache::has('inbox:report-keys:'.$user->id))->toBeFalse();

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('inbox.unread_count', 2));
});

test('guests cannot access inbox', function () {
    $this->get(route('inbox.index'))->assertRedirect(route('login'));
    $this->get(route('inbox.items.create'))->assertRedirect(route('login'));
});

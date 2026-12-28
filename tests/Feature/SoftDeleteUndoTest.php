<?php

use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\JournalEntry;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Resource;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\User;

dataset('soft deletable records', [
    'goals' => ['goals', Goal::class],
    'projects' => ['projects', Project::class],
    'opportunities' => ['opportunities', Opportunity::class],
    'todos' => ['todos', Todo::class],
    'notes' => ['notes', Note::class],
    'resources' => ['resources', Resource::class],
    'learning items' => ['learning-items', LearningItem::class],
    'schedules' => ['schedules', Schedule::class],
    'events' => ['events', Event::class],
    'journal' => ['journal', JournalEntry::class],
    'habits' => ['habits', Habit::class],
]);

test('deleting a record soft deletes it and exposes an undo action', function (string $routePrefix, string $modelClass) {
    $user = User::factory()->create();
    $record = $modelClass::factory()->for($user)->create();
    $this->actingAs($user);

    $response = $this->delete(route("{$routePrefix}.destroy", $record));

    $response->assertRedirect(route("{$routePrefix}.index"));
    $this->assertSoftDeleted($record);
    $toast = session('inertia.flash_data.toast');
    expect($toast['message'])->not->toBe('');
    expect($toast['action']['label'])->toBe('Undo');
    expect($toast['action']['url'])->toContain("/restore/{$routePrefix}/{$record->id}");
})->with('soft deletable records');

test('undo restores a soft deleted record', function (string $routePrefix, string $modelClass) {
    $user = User::factory()->create();
    $record = $modelClass::factory()->for($user)->create();
    $this->actingAs($user)->from(route("{$routePrefix}.index"));

    $this->delete(route("{$routePrefix}.destroy", $record));
    $undoUrl = session('inertia.flash_data.toast.action.url');

    $this->post($undoUrl)->assertRedirect(route("{$routePrefix}.index"));

    $this->assertNotSoftDeleted($record);
    expect($record->fresh()->trashed())->toBeFalse();
})->with('soft deletable records');

test('users cannot restore another users record', function (string $routePrefix, string $modelClass) {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $record = $modelClass::factory()->for($owner)->create();
    $record->delete();
    $this->actingAs($otherUser);

    $this->post(route('restore', ['resource' => $routePrefix, 'id' => $record->id]))
        ->assertNotFound();

    $this->assertSoftDeleted($record);
})->with('soft deletable records');

test('guests are redirected to login when restoring records', function () {
    $record = Note::factory()->create();
    $record->delete();

    $this->post(route('restore', ['resource' => 'notes', 'id' => $record->id]))
        ->assertRedirect(route('login'));
    $this->assertSoftDeleted($record);
});

test('soft deleted records are hidden from index pages', function () {
    $user = User::factory()->create();
    $kept = Note::factory()->for($user)->create(['title' => 'Kept note']);
    $deleted = Note::factory()->for($user)->create(['title' => 'Deleted note']);
    $this->actingAs($user);

    $this->delete(route('notes.destroy', $deleted));

    $this->get(route('notes.index', ['scope' => 'all']))->assertInertia(fn ($page) => $page
        ->has('notes.data', 1)
        ->where('notes.data.0.title', 'Kept note'));
    expect($kept->fresh()->trashed())->toBeFalse();
});

test('bulk todo updates flash undo and bulk undo restores previous statuses', function () {
    $user = User::factory()->create();
    $first = Todo::factory()->for($user)->create(['status' => 'todo']);
    $second = Todo::factory()->for($user)->completed()->create([
        'completed_at' => now()->subDay(),
    ]);
    $this->actingAs($user)->from(route('todos.index'));

    $this->post(route('todos.bulk'), [
        'ids' => [$first->id, $second->id],
        'status' => 'cancelled',
    ])->assertRedirect(route('todos.index'));

    expect($first->fresh()->status->value)->toBe('cancelled');
    expect($second->fresh()->status->value)->toBe('cancelled');

    $undoUrl = session('inertia.flash_data.toast.action.url');
    expect($undoUrl)->toContain('/todos/bulk-undo/');

    $this->post($undoUrl)->assertRedirect(route('todos.index'));

    expect($first->fresh()->status->value)->toBe('todo');
    expect($first->fresh()->completed_at)->toBeNull();
    expect($second->fresh()->status->value)->toBe('completed');
    expect($second->fresh()->completed_at)->not->toBeNull();
});

test('bulk undo token is single use and unknown tokens return 404', function () {
    $user = User::factory()->create();
    $todo = Todo::factory()->for($user)->create();
    $this->actingAs($user);

    $this->post(route('todos.bulk'), ['ids' => [$todo->id], 'status' => 'completed']);
    $undoUrl = session('inertia.flash_data.toast.action.url');

    $this->post($undoUrl)->assertRedirect();
    $this->post($undoUrl)->assertNotFound();
});

test('soft deleted records cannot be used as parent links', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    $goal->delete();
    $this->actingAs($user);

    $this->post(route('todos.store'), [
        'title' => 'Orphan todo',
        'description' => 'desc',
        'status' => 'todo',
        'priority' => 'medium',
        'due_date' => now()->toDateString(),
        'goal_id' => $goal->id,
        'context' => 'goal',
    ])->assertInvalid('goal_id');

    $this->assertDatabaseCount('todos', 0);
});

test('projects cannot link to another users goal', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $foreignGoal = Goal::factory()->for($otherUser)->create();
    $this->actingAs($user);

    $this->post(route('projects.store'), [
        'title' => 'Foreign goal project',
        'description' => 'desc',
        'status' => 'active',
        'start_date' => now()->toDateString(),
        'target_date' => now()->addMonth()->toDateString(),
        'goal_id' => $foreignGoal->id,
    ])->assertInvalid('goal_id');

    $this->assertDatabaseCount('projects', 0);
});

dataset('todo parent contexts', [
    'project' => ['projects.todos', 'project_id'],
    'goal' => ['goals.todos', 'goal_id'],
    'learning item' => ['learning-items.todos', 'learning_item_id'],
]);

test('deleting a todo opened from a parent context returns to that parent tab', function (string $routeName, string $foreignKey) {
    $user = User::factory()->create();
    $parent = match ($foreignKey) {
        'project_id' => Project::factory()->for($user)->create(),
        'goal_id' => Goal::factory()->for($user)->create(),
        'learning_item_id' => LearningItem::factory()->for($user)->create(),
    };
    $todo = Todo::factory()->for($user)->create([$foreignKey => $parent->id]);
    $this->actingAs($user);

    $response = $this->delete(route('todos.destroy', $todo));

    $response->assertRedirect(route($routeName, $parent));
    $this->assertSoftDeleted($todo);
})->with('todo parent contexts');

test('deleting parented records returns to their parent tab', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    $project = Project::factory()->for($user)->for($goal)->create();
    $learningItem = LearningItem::factory()->for($user)->for($goal)->create();
    $opportunity = Opportunity::factory()->for($user)->for($goal)->create();
    $projectNote = Note::factory()->for($user)->create(['project_id' => $project->id]);
    $goalNote = Note::factory()->for($user)->create(['goal_id' => $goal->id]);
    $learningNote = Note::factory()->for($user)->create(['learning_item_id' => $learningItem->id]);
    $projectResource = Resource::factory()->for($user)->create(['project_id' => $project->id]);
    $goalResource = Resource::factory()->for($user)->create(['goal_id' => $goal->id]);
    $learningResource = Resource::factory()->for($user)->create(['learning_item_id' => $learningItem->id]);
    $this->actingAs($user);

    $this->delete(route('notes.destroy', $projectNote))
        ->assertRedirect(route('projects.notes', $project));
    $this->delete(route('notes.destroy', $goalNote))
        ->assertRedirect(route('goals.notes', $goal));
    $this->delete(route('notes.destroy', $learningNote))
        ->assertRedirect(route('learning-items.notes', $learningItem));
    $this->delete(route('resources.destroy', $projectResource))
        ->assertRedirect(route('projects.resources', $project));
    $this->delete(route('resources.destroy', $goalResource))
        ->assertRedirect(route('goals.resources', $goal));
    $this->delete(route('resources.destroy', $learningResource))
        ->assertRedirect(route('learning-items.resources', $learningItem));
    $this->delete(route('opportunities.destroy', $opportunity))
        ->assertRedirect(route('goals.opportunities', $goal));
    $this->delete(route('projects.destroy', $project))
        ->assertRedirect(route('goals.projects', $goal));
    $this->delete(route('learning-items.destroy', $learningItem))
        ->assertRedirect(route('goals.learning-items', $goal));
});

test('deleting a child of a soft deleted parent falls back to the main index', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    $project = Project::factory()->for($user)->for($goal)->create();
    $goal->delete();
    $this->actingAs($user);

    $this->delete(route('projects.destroy', $project))
        ->assertRedirect(route('projects.index'));

    $this->assertSoftDeleted($project);
});

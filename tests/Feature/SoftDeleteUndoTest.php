<?php

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Resource;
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

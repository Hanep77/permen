<?php

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Project;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('notes index renders the notes list', function () {
    $user = User::factory()->create();
    Note::factory()->for($user)->create(['title' => 'Solo note']);
    Project::factory()->for($user)->create(['title' => 'Alpha project']);
    Goal::factory()->for($user)->create(['title' => 'Beta goal']);
    $this->actingAs($user);

    $this->get(route('notes.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('notes/index')
            ->has('notes.data', 1)
            ->where('notes.data.0.title', 'Solo note'));
});

test('notes show renders the workspace with the selected note editable', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create(['title' => 'Alpha project']);
    $learningItem = LearningItem::factory()->for($user)->create(['title' => 'Alpha learning']);
    $note = Note::factory()->for($user)->create([
        'title' => 'Selected note',
        'content' => 'Hello world',
        'project_id' => $project->id,
        'learning_item_id' => $learningItem->id,
    ]);
    $this->actingAs($user);

    $this->get(route('notes.show', $note))
        ->assertInertia(fn (Assert $page) => $page
            ->component('notes/show')
            ->where('note.id', $note->id)
            ->where('note.title', 'Selected note')
            ->where('note.content', 'Hello world')
            ->where('note.project.id', $project->id)
            ->where('note.learning_item.id', $learningItem->id)
            ->has('projects', 1)
            ->has('goals', 0)
            ->has('learningItems', 1));
});

test('autosaving a note returns the updated note as json', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    $goal = Goal::factory()->for($user)->create();
    $learningItem = LearningItem::factory()->for($user)->create();
    $note = Note::factory()->for($user)->create(['title' => 'Old title', 'content' => 'Old content']);
    $this->actingAs($user);

    $response = $this->patchJson(route('notes.update', $note), [
        'title' => 'New title',
        'content' => 'New content',
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'learning_item_id' => $learningItem->id,
    ]);

    $response->assertOk()
        ->assertJsonPath('note.id', $note->id)
        ->assertJsonPath('note.title', 'New title')
        ->assertJsonPath('note.content', 'New content')
        ->assertJsonPath('note.project.id', $project->id)
        ->assertJsonPath('note.goal.id', $goal->id)
        ->assertJsonPath('note.learning_item.id', $learningItem->id);
    $this->assertDatabaseHas('notes', [
        'id' => $note->id,
        'title' => 'New title',
        'content' => 'New content',
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'learning_item_id' => $learningItem->id,
    ]);
});

test('autosaving a note allows clearing title and content', function () {
    $user = User::factory()->create();
    $note = Note::factory()->for($user)->create(['title' => 'Old title', 'content' => 'Old content']);
    $this->actingAs($user);

    $this->patchJson(route('notes.update', $note), [
        'title' => '',
        'content' => '',
    ])->assertOk();

    $note->refresh();
    expect($note->title)->toBe('');
    expect($note->content)->toBe('');
});

test('autosaving a note validates title length', function () {
    $user = User::factory()->create();
    $note = Note::factory()->for($user)->create();
    $this->actingAs($user);

    $this->patchJson(route('notes.update', $note), [
        'title' => str_repeat('a', 101),
    ])->assertInvalid('title');
});

test('quick create makes a new note in the given owned context', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    $learningItem = LearningItem::factory()->for($user)->create();
    $this->actingAs($user);

    $response = $this->post(route('notes.quick', [
        'project_id' => $project->id,
        'learning_item_id' => $learningItem->id,
    ]));

    $note = Note::firstWhere('title', 'Untitled');
    expect($note)->not->toBeNull();
    $response->assertRedirect(route('notes.show', $note));
    $response->assertSessionHas('success', 'Note created successfully.');
    expect($note->user_id)->toBe($user->id);
    expect($note->project_id)->toBe($project->id);
    expect($note->goal_id)->toBeNull();
    expect($note->learning_item_id)->toBe($learningItem->id);
    expect($note->content)->toBe('');
});

test('quick create ignores another users project goal or learning item', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $foreignProject = Project::factory()->for($otherUser)->create();
    $foreignGoal = Goal::factory()->for($otherUser)->create();
    $foreignLearningItem = LearningItem::factory()->for($otherUser)->create();
    $this->actingAs($user);

    $response = $this->post(route('notes.quick', [
        'project_id' => $foreignProject->id,
        'goal_id' => $foreignGoal->id,
        'learning_item_id' => $foreignLearningItem->id,
    ]));

    $note = Note::firstWhere('title', 'Untitled');
    $response->assertRedirect(route('notes.show', $note));
    expect($note->project_id)->toBeNull();
    expect($note->goal_id)->toBeNull();
    expect($note->learning_item_id)->toBeNull();
});

test('guests cannot quick create notes', function () {
    $this->post(route('notes.quick'))->assertRedirect(route('login'));
    $this->assertDatabaseCount('notes', 0);
});

test('legacy note create and edit routes redirect into the workspace', function () {
    $user = User::factory()->create();
    $note = Note::factory()->for($user)->create();
    $this->actingAs($user);

    $this->get(route('notes.create'))->assertRedirect(route('notes.index'));
    $this->get(route('notes.edit', $note))->assertRedirect(route('notes.show', $note));
});

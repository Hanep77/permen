<?php

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Resource;
use App\Models\Todo;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('session success messages are converted into Inertia flash toasts', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->from(route('goals.index'));

    $this->post(route('goals.store'), [
        'title' => 'Toast goal',
        'description' => 'Description',
        'status' => 'active',
        'start_date' => now()->toDateString(),
        'target_date' => now()->addMonth()->toDateString(),
        'redirect' => 'back',
    ])->assertRedirect(route('goals.index'));

    $this->get(route('goals.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->hasFlash('toast.message', 'Goal created successfully.'));
});

test('deleting a parent cascades soft deletes and restoring restores the batch', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    $project = Project::factory()->for($user)->for($goal)->create();
    $projectNote = Note::factory()->for($user)->create(['project_id' => $project->id]);
    $projectTodo = Todo::factory()->for($user)->create(['project_id' => $project->id]);
    $goalTodo = Todo::factory()->for($user)->create(['goal_id' => $goal->id]);
    $opportunity = Opportunity::factory()->for($user)->for($goal)->create();
    $learningItem = LearningItem::factory()->for($user)->for($goal)->create();
    $learningNote = Note::factory()->for($user)->create(['learning_item_id' => $learningItem->id]);
    $resource = Resource::factory()->for($user)->create(['learning_item_id' => $learningItem->id]);
    $previouslyDeletedNote = Note::factory()->for($user)->create(['project_id' => $project->id]);
    $previouslyDeletedNote->delete();
    $this->actingAs($user);

    $this->delete(route('goals.destroy', $goal))->assertRedirect(route('goals.index'));

    foreach ([$goal, $project, $projectNote, $projectTodo, $goalTodo, $opportunity, $learningItem, $learningNote, $resource] as $model) {
        $this->assertSoftDeleted($model);
    }
    $this->assertSoftDeleted($previouslyDeletedNote);

    $this->post(route('restore', ['resource' => 'goals', 'id' => $goal->id]));

    foreach ([$goal, $project, $projectNote, $projectTodo, $goalTodo, $opportunity, $learningItem, $learningNote, $resource] as $model) {
        $this->assertNotSoftDeleted($model);
    }
    $this->assertSoftDeleted($previouslyDeletedNote);
});

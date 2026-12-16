<?php

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Project;
use App\Models\Todo;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('todo options returns only the current users parents ordered by title', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Project::factory()->for($user)->create(['title' => 'Zeta project']);
    Project::factory()->for($user)->create(['title' => 'Alpha project']);
    Project::factory()->for($otherUser)->create(['title' => 'Foreign project']);
    Goal::factory()->for($user)->create(['title' => 'Beta goal']);
    LearningItem::factory()->for($user)->create(['title' => 'Gamma item']);
    $this->actingAs($user);

    $this->getJson(route('todos.options'))
        ->assertOk()
        ->assertJsonCount(2, 'projects')
        ->assertJsonPath('projects.0.title', 'Alpha project')
        ->assertJsonPath('projects.1.title', 'Zeta project')
        ->assertJsonCount(1, 'goals')
        ->assertJsonPath('goals.0.title', 'Beta goal')
        ->assertJsonCount(1, 'learningItems')
        ->assertJsonPath('learningItems.0.title', 'Gamma item');
});

test('guests are redirected to login for todo options', function () {
    $this->get(route('todos.options'))->assertRedirect(route('login'));
});

test('storing a todo with redirect back returns to the previous page', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    $goal = Goal::factory()->for($user)->create();
    $this->actingAs($user)->from(route('todos.index', ['scope' => 'all']));

    $response = $this->post(route('todos.store'), [
        'title' => 'Drawer todo',
        'description' => 'Created from the drawer',
        'status' => 'todo',
        'priority' => 'high',
        'due_date' => now()->toDateString(),
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'learning_item_id' => '',
        'context' => 'project',
        'redirect' => 'back',
    ]);

    $response->assertRedirect(route('todos.index', ['scope' => 'all']));
    $response->assertSessionHas('success', 'Todo created successfully.');
    $this->assertDatabaseHas('todos', [
        'user_id' => $user->id,
        'title' => 'Drawer todo',
        'project_id' => $project->id,
        'goal_id' => $goal->id,
    ]);
});

test('storing a todo from the drawer with no linked parents creates an independent todo', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->from(route('dashboard'));

    $response = $this->post(route('todos.store'), [
        'title' => 'Solo todo',
        'description' => '',
        'status' => 'todo',
        'priority' => 'medium',
        'due_date' => now()->toDateString(),
        'project_id' => '',
        'goal_id' => '',
        'learning_item_id' => '',
        'context' => 'independent',
        'redirect' => 'back',
    ]);

    $response->assertRedirect(route('dashboard'));
    $todo = Todo::firstWhere('title', 'Solo todo');
    expect($todo->project_id)->toBeNull();
    expect($todo->goal_id)->toBeNull();
    expect($todo->learning_item_id)->toBeNull();
});

test('storing a todo rejects an unknown redirect mode', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->post(route('todos.store'), [
        'title' => 'Bad redirect',
        'description' => '',
        'status' => 'todo',
        'priority' => 'medium',
        'due_date' => now()->toDateString(),
        'redirect' => 'https://example.com',
    ])->assertInvalid('redirect');
    $this->assertDatabaseCount('todos', 0);
});

test('todo create page receives parent options for the shared form', function () {
    $user = User::factory()->create();
    Project::factory()->for($user)->create(['title' => 'Alpha project']);
    Goal::factory()->for($user)->create(['title' => 'Beta goal']);
    LearningItem::factory()->for($user)->create(['title' => 'Gamma item']);
    $this->actingAs($user);

    $this->get(route('todos.create'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('todos/create')
            ->has('projects', 1)
            ->where('projects.0.title', 'Alpha project')
            ->has('goals', 1)
            ->where('goals.0.title', 'Beta goal')
            ->has('learningItems', 1)
            ->where('learningItems.0.title', 'Gamma item'));
});

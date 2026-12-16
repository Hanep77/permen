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

test('goals index filters by search and status', function () {
    $user = User::factory()->create();
    Goal::factory()->for($user)->create(['title' => 'Launch website', 'status' => 'active']);
    Goal::factory()->for($user)->draft()->create(['title' => 'Launch newsletter']);
    Goal::factory()->for($user)->create(['title' => 'Learn guitar']);
    $this->actingAs($user);

    $this->get(route('goals.index', ['search' => 'Launch']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('goals/index')
            ->has('goals.data', 2)
            ->where('filters.search', 'Launch'));

    $this->get(route('goals.index', ['status' => 'draft']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('goals.data', 1)
            ->where('goals.data.0.title', 'Launch newsletter'));
});

test('projects index filters by search, status and goal', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    Project::factory()->for($user)->for($goal)->create(['title' => 'Website redesign']);
    Project::factory()->for($user)->completed()->create(['title' => 'Website audit']);
    Project::factory()->for($user)->create(['title' => 'Mobile app']);
    $this->actingAs($user);

    $this->get(route('projects.index', ['search' => 'Website', 'status' => 'active']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('projects.data', 1)
            ->where('projects.data.0.title', 'Website redesign'));

    $this->get(route('projects.index', ['goal_id' => $goal->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('projects.data', 1)
            ->where('projects.data.0.title', 'Website redesign'));
});

test('opportunities index filters by status, priority, search and scope', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    Opportunity::factory()->for($user)->create(['title' => 'Consulting lead', 'priority' => 'high', 'goal_id' => $goal->id]);
    Opportunity::factory()->for($user)->create(['title' => 'Speaking gig', 'priority' => 'low']);
    $this->actingAs($user);

    $this->get(route('opportunities.index', ['priority' => 'high', 'scope' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('opportunities.data', 1)
            ->where('opportunities.data.0.title', 'Consulting lead'));

    $this->get(route('opportunities.index', ['search' => 'Speaking']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('opportunities.data', 1)
            ->where('opportunities.data.0.title', 'Speaking gig'));

    $this->get(route('opportunities.index', ['goal_id' => $goal->id, 'scope' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('opportunities.data', 1)
            ->where('opportunities.data.0.title', 'Consulting lead'));
});

test('todos index filters by search, status, priority and project', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    Todo::factory()->for($user)->for($project)->create(['title' => 'Write docs', 'status' => 'todo', 'priority' => 'high']);
    Todo::factory()->for($user)->completed()->create(['title' => 'Write tests', 'priority' => 'low']);
    Todo::factory()->for($user)->create(['title' => 'Buy milk']);
    $this->actingAs($user);

    $this->get(route('todos.index', ['scope' => 'all', 'search' => 'Write']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('todos.data', 2));

    $this->get(route('todos.index', ['scope' => 'all', 'status' => 'todo', 'priority' => 'high']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('todos.data', 1)
            ->where('todos.data.0.title', 'Write docs'));

    $this->get(route('todos.index', ['scope' => 'all', 'project_id' => $project->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('todos.data', 1)
            ->where('todos.data.0.title', 'Write docs'));
});

test('notes and resources indexes filter by search, type, parent and scope', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    $item = LearningItem::factory()->for($user)->create();
    Note::factory()->for($user)->create(['title' => 'Meeting notes', 'content' => 'Budget planning', 'goal_id' => $goal->id]);
    Note::factory()->for($user)->create(['title' => 'Grocery list', 'content' => 'Milk']);
    Resource::factory()->for($user)->create(['title' => 'Laravel docs', 'type' => 'documentation', 'learning_item_id' => $item->id]);
    Resource::factory()->for($user)->create(['title' => 'Cooking video', 'type' => 'video']);
    $this->actingAs($user);

    $this->get(route('notes.index', ['search' => 'Budget', 'scope' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('notes.data', 1)
            ->where('notes.data.0.title', 'Meeting notes'));

    $this->get(route('notes.index', ['goal_id' => $goal->id, 'scope' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('notes.data', 1)
            ->where('notes.data.0.title', 'Meeting notes'));

    $this->get(route('resources.index', ['type' => 'documentation', 'scope' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources.data', 1)
            ->where('resources.data.0.title', 'Laravel docs'));

    $this->get(route('resources.index', ['learning_item_id' => $item->id, 'scope' => 'all']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources.data', 1)
            ->where('resources.data.0.title', 'Laravel docs'));
});

test('learning items index filters by search and type', function () {
    $user = User::factory()->create();
    LearningItem::factory()->for($user)->create(['title' => 'Laravel book', 'type' => 'book']);
    LearningItem::factory()->for($user)->create(['title' => 'Laravel course', 'type' => 'course']);
    $this->actingAs($user);

    $this->get(route('learning-items.index', ['search' => 'Laravel', 'type' => 'course']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('learning-items/index')
            ->has('learningItems.data', 1)
            ->where('learningItems.data.0.title', 'Laravel course'));
});

test('index filters never include another users records', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Goal::factory()->for($otherUser)->create(['title' => 'Matching goal', 'status' => 'active']);
    Project::factory()->for($otherUser)->create(['title' => 'Matching project']);
    Opportunity::factory()->for($otherUser)->create(['title' => 'Matching opportunity']);
    Todo::factory()->for($otherUser)->create(['title' => 'Matching todo']);
    Note::factory()->for($otherUser)->create(['title' => 'Matching note', 'content' => 'Matching']);
    Resource::factory()->for($otherUser)->create(['title' => 'Matching resource']);
    LearningItem::factory()->for($otherUser)->create(['title' => 'Matching learning item']);
    $this->actingAs($user);

    $filters = ['search' => 'Matching', 'scope' => 'all'];

    $this->get(route('goals.index', $filters))->assertInertia(fn (Assert $page) => $page->has('goals.data', 0));
    $this->get(route('projects.index', $filters))->assertInertia(fn (Assert $page) => $page->has('projects.data', 0));
    $this->get(route('opportunities.index', $filters))->assertInertia(fn (Assert $page) => $page->has('opportunities.data', 0));
    $this->get(route('todos.index', $filters))->assertInertia(fn (Assert $page) => $page->has('todos.data', 0));
    $this->get(route('notes.index', $filters))->assertInertia(fn (Assert $page) => $page->has('notes.data', 0));
    $this->get(route('resources.index', $filters))->assertInertia(fn (Assert $page) => $page->has('resources.data', 0));
    $this->get(route('learning-items.index', $filters))->assertInertia(fn (Assert $page) => $page->has('learningItems.data', 0));
});

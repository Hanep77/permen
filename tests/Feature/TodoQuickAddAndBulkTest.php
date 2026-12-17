<?php

use App\Enums\TodoStatus;
use App\Models\Todo;
use App\Models\User;

test('quick add creates a todo for the current user due today', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->from(route('dashboard'));

    $response = $this->post(route('todos.quick'), ['title' => 'Call dentist']);

    $response->assertRedirect(route('dashboard'));
    $response->assertSessionHas('success', 'Todo added successfully.');
    $todo = Todo::firstWhere('title', 'Call dentist');
    expect($todo->user_id)->toBe($user->id);
    expect($todo->status)->toBe(TodoStatus::Todo);
    expect($todo->description)->toBeNull();
    expect($todo->due_date->toDateString())->toBe(now()->toDateString());
});

test('quick add requires a title', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->post(route('todos.quick'), ['title' => ''])->assertInvalid('title');
    $this->assertDatabaseCount('todos', 0);
});

test('bulk update completes selected todos owned by the current user', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $selected = Todo::factory()->for($user)->count(2)->create();
    $unselected = Todo::factory()->for($user)->create();
    $foreign = Todo::factory()->for($otherUser)->create();
    $this->actingAs($user);

    $response = $this->from(route('todos.index'))->post(route('todos.bulk'), [
        'ids' => [...$selected->modelKeys(), $foreign->id],
        'status' => 'completed',
    ]);

    $response->assertRedirect(route('todos.index'));
    $response->assertSessionHas('inertia.flash_data.toast.message', 'Todos updated successfully.');
    foreach ($selected as $todo) {
        expect($todo->fresh()->status)->toBe(TodoStatus::Completed);
        expect($todo->fresh()->completed_at)->not->toBeNull();
    }
    expect($unselected->fresh()->status)->toBe(TodoStatus::Todo);
    expect($foreign->fresh()->status)->toBe(TodoStatus::Todo);
});

test('bulk update reopening a todo clears completed_at', function () {
    $user = User::factory()->create();
    $todo = Todo::factory()->for($user)->completed()->create();
    $this->actingAs($user);

    $this->post(route('todos.bulk'), [
        'ids' => [$todo->id],
        'status' => 'todo',
    ])->assertRedirect();

    expect($todo->fresh()->status)->toBe(TodoStatus::Todo);
    expect($todo->fresh()->completed_at)->toBeNull();
});

test('bulk update validates ids and status', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->post(route('todos.bulk'), ['ids' => [], 'status' => 'completed'])->assertInvalid('ids');
    $this->post(route('todos.bulk'), ['ids' => [1], 'status' => 'bogus'])->assertInvalid('status');
});

test('guests cannot quick add or bulk update todos', function () {
    $todo = Todo::factory()->create();

    $this->post(route('todos.quick'), ['title' => 'Guest todo'])->assertRedirect(route('login'));
    $this->post(route('todos.bulk'), ['ids' => [$todo->id], 'status' => 'completed'])->assertRedirect(route('login'));
    expect($todo->fresh()->status)->toBe(TodoStatus::Todo);
});

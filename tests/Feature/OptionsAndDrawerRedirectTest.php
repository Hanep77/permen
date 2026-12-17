<?php

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Project;
use App\Models\User;

test('options endpoint returns owned lookup options ordered by title', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Project::factory()->for($user)->create(['title' => 'Zeta project']);
    Project::factory()->for($user)->create(['title' => 'Alpha project']);
    Project::factory()->for($otherUser)->create(['title' => 'Foreign project']);
    Goal::factory()->for($user)->create(['title' => 'Beta goal']);
    LearningItem::factory()->for($user)->create(['title' => 'Gamma item']);
    $this->actingAs($user);

    $this->getJson(route('options'))
        ->assertOk()
        ->assertJsonCount(2, 'projects')
        ->assertJsonPath('projects.0.title', 'Alpha project')
        ->assertJsonPath('projects.1.title', 'Zeta project')
        ->assertJsonCount(1, 'goals')
        ->assertJsonPath('goals.0.title', 'Beta goal')
        ->assertJsonCount(1, 'learningItems')
        ->assertJsonPath('learningItems.0.title', 'Gamma item');
});

test('guests are redirected to login for the options endpoint', function () {
    $this->get(route('options'))->assertRedirect(route('login'));
});

dataset('drawer create endpoints', [
    'goals' => [
        'goals.index',
        'goals.store',
        'goals',
        fn (User $user): array => [
            'title' => 'Drawer goal',
            'description' => 'Goal description',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'target_date' => now()->addMonth()->toDateString(),
            'redirect' => 'back',
        ],
    ],
    'projects' => [
        'projects.index',
        'projects.store',
        'projects',
        fn (User $user): array => [
            'title' => 'Drawer project',
            'description' => 'Project description',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'target_date' => now()->addMonth()->toDateString(),
            'redirect' => 'back',
        ],
    ],
    'opportunities' => [
        'opportunities.index',
        'opportunities.store',
        'opportunities',
        fn (User $user): array => [
            'title' => 'Drawer opportunity',
            'description' => 'Opportunity description',
            'status' => 'new',
            'source' => 'web',
            'priority' => 'medium',
            'estimated_value' => 'medium',
            'next_action' => 'Call them',
            'due_date' => now()->addWeek()->toDateString(),
            'context' => 'independent',
            'redirect' => 'back',
        ],
    ],
    'resources' => [
        'resources.index',
        'resources.store',
        'resources',
        fn (User $user): array => [
            'title' => 'Drawer resource',
            'description' => 'Resource description',
            'url' => 'https://example.com',
            'type' => 'article',
            'context' => 'independent',
            'redirect' => 'back',
        ],
    ],
    'learning items' => [
        'learning-items.index',
        'learning-items.store',
        'learning_items',
        fn (User $user): array => [
            'title' => 'Drawer learning item',
            'description' => 'Learning description',
            'type' => 'book',
            'start_at' => now()->toDateString(),
            'context' => 'independent',
            'redirect' => 'back',
        ],
    ],
]);

test('creating a record from a drawer returns to the previous page', function (
    string $indexRoute,
    string $storeRoute,
    string $table,
    Closure $payload,
) {
    $user = User::factory()->create();
    $this->actingAs($user)->from(route($indexRoute));

    $response = $this->post(route($storeRoute), $payload($user));

    $response->assertRedirect(route($indexRoute));
    $response->assertSessionHas('success');
    $this->assertDatabaseCount($table, 1);
})->with('drawer create endpoints');

test('drawer create endpoints reject unknown redirect modes', function (
    string $indexRoute,
    string $storeRoute,
    string $table,
    Closure $payload,
) {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->post(route($storeRoute), [
        ...$payload($user),
        'redirect' => 'https://example.com',
    ])->assertInvalid('redirect');

    $this->assertDatabaseCount($table, 0);
})->with('drawer create endpoints');

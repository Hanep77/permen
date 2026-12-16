<?php

use App\Enums\OpportunityStatus;
use App\Enums\ProjectStatus;
use App\Models\Goal;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\User;

test('converting an opportunity creates a project and marks the opportunity won', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create();
    $opportunity = Opportunity::factory()->for($user)->for($goal)->create([
        'title' => 'Consulting contract',
        'description' => 'Build a dashboard',
        'due_date' => now()->addDays(20),
        'status' => OpportunityStatus::Pursuing->value,
    ]);
    $this->actingAs($user);

    $response = $this->post(route('opportunities.convert', $opportunity));

    $project = Project::firstWhere('title', 'Consulting contract');
    expect($project)->not->toBeNull();
    $response->assertRedirect(route('projects.show', $project));
    $response->assertSessionHas('success', 'Opportunity converted to project successfully.');
    expect($project->user_id)->toBe($user->id);
    expect($project->goal_id)->toBe($goal->id);
    expect($project->description)->toBe('Build a dashboard');
    expect($project->status)->toBe(ProjectStatus::Active);
    expect($project->start_date->toDateString())->toBe(now()->toDateString());
    expect($project->target_date->toDateString())->toBe(now()->addDays(20)->toDateString());
    expect($opportunity->fresh()->status)->toBe(OpportunityStatus::Won);
    expect($opportunity->fresh()->project_id)->toBe($project->id);
});

test('converting an opportunity already converted redirects to its project without creating another', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for($user)->create();
    $opportunity = Opportunity::factory()->for($user)->won()->create(['project_id' => $project->id]);
    $this->actingAs($user);

    $response = $this->post(route('opportunities.convert', $opportunity));

    $response->assertRedirect(route('projects.show', $project));
    $response->assertSessionHas('success', 'Opportunity has already been converted.');
    $this->assertDatabaseCount('projects', 1);
});

test('users cannot convert another users opportunity', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $opportunity = Opportunity::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->post(route('opportunities.convert', $opportunity))->assertForbidden();
    $this->assertDatabaseCount('projects', 0);
    expect($opportunity->fresh()->status)->toBe(OpportunityStatus::New);
});

test('guests are redirected to login when converting opportunities', function () {
    $opportunity = Opportunity::factory()->create();

    $this->post(route('opportunities.convert', $opportunity))->assertRedirect(route('login'));
});

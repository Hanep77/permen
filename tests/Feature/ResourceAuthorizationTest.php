<?php

use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Resource;
use App\Models\Todo;
use App\Models\User;

dataset('owned resources', [
    'goals' => ['goals', fn (User $user) => Goal::factory()->for($user)->create(), 'goals'],
    'projects' => ['projects', fn (User $user) => Project::factory()->for($user)->create(), 'projects'],
    'opportunities' => ['opportunities', fn (User $user) => Opportunity::factory()->for($user)->create(), 'opportunities'],
    'todos' => ['todos', fn (User $user) => Todo::factory()->for($user)->create(), 'todos'],
    'notes' => ['notes', fn (User $user) => Note::factory()->for($user)->create(), 'notes'],
    'resources' => ['resources', fn (User $user) => Resource::factory()->for($user)->create(), 'resources'],
    'learning items' => ['learning-items', fn (User $user) => LearningItem::factory()->for($user)->create(), 'learning-items'],
]);

test('guests are redirected to login for resource pages', function (string $prefix, Closure $factory) {
    $model = $factory(User::factory()->create());

    $this->get(route("{$prefix}.index"))->assertRedirect(route('login'));
    $this->get(route("{$prefix}.show", $model))->assertRedirect(route('login'));
})->with('owned resources');

test('users cannot view, update or delete another users records', function (string $prefix, Closure $factory) {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $model = $factory($owner);
    $this->actingAs($otherUser);

    $this->get(route("{$prefix}.show", $model))->assertForbidden();
    $this->patch(route("{$prefix}.update", $model), [])->assertForbidden();
    $this->delete(route("{$prefix}.destroy", $model))->assertForbidden();
    $this->assertModelExists($model);
})->with('owned resources');

<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('desktop requests sign in the existing local user automatically', function () {
    config(['nativephp-internal.running' => true]);
    $user = User::factory()->create(['email_verified_at' => null]);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('desktop', true)
            ->where('auth.user.id', $user->id));

    $this->assertAuthenticatedAs($user);
    expect($user->fresh()->email_verified_at)->not->toBeNull();
});

test('desktop requests create a verified local user when none exists', function () {
    config(['nativephp-internal.running' => true]);

    $this->get(route('dashboard'))->assertOk();

    $user = User::query()->sole();

    expect($user->name)->toBe('Local User');
    expect($user->email)->toBe('local@permen.app');
    expect($user->email_verified_at)->not->toBeNull();
    $this->assertAuthenticatedAs($user);
});

test('desktop requests keep the already authenticated user', function () {
    config(['nativephp-internal.running' => true]);
    $firstUser = User::factory()->create(['email_verified_at' => null]);
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.id', $user->id));

    $this->assertAuthenticatedAs($user);
    expect(User::query()->count())->toBe(2);
    expect($firstUser->fresh()->email_verified_at)->toBeNull();
});

test('browser requests are not signed in automatically', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
    $this->assertGuest();
    expect(User::query()->count())->toBe(0);
});

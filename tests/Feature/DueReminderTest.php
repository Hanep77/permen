<?php

use App\Models\Goal;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Todo;
use App\Models\User;
use App\Notifications\DueReminder;
use Illuminate\Support\Facades\Notification;

function markAllReadUser(): User
{
    return User::factory()->create();
}

test('scheduled reminder sends a database notification to users with due items', function () {
    Notification::fake();
    $user = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();
    Todo::factory()->for($user)->dueToday()->create();
    Opportunity::factory()->for($user)->overdue()->create();
    Goal::factory()->for($user)->create(['target_date' => now()->addDay()->toDateString()]);
    Project::factory()->for($user)->create(['target_date' => now()->addDay()->toDateString()]);

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertSentTo($user, DueReminder::class, function (DueReminder $notification) use ($user): bool {
        return $notification->reminderDate === now()->toDateString()
            && count($notification->lines) === 5
            && $user->id !== null;
    });
});

test('scheduled reminder skips users without due items', function () {
    Notification::fake();
    $user = User::factory()->create();
    Todo::factory()->for($user)->create(['due_date' => now()->addDays(10)]);

    $this->artisan('reminders:send-due')->assertSuccessful();

    Notification::assertNothingSentTo($user);
});

test('scheduled reminder only sends one notification per user per day', function () {
    $user = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();

    $this->artisan('reminders:send-due')->assertSuccessful();
    $this->artisan('reminders:send-due')->assertSuccessful();

    expect($user->notifications()->count())->toBe(1);
    expect($user->unreadNotifications()->count())->toBe(1);
});

test('marking notifications read only clears the current users notifications', function () {
    $user = markAllReadUser();
    $otherUser = User::factory()->create();
    Todo::factory()->for($user)->overdue()->create();
    Todo::factory()->for($otherUser)->overdue()->create();
    $this->artisan('reminders:send-due')->assertSuccessful();
    $this->actingAs($user);

    $this->post(route('notifications.read-all'))->assertRedirect();

    expect($user->unreadNotifications()->count())->toBe(0);
    expect($user->notifications()->count())->toBe(1);
    expect($otherUser->unreadNotifications()->count())->toBe(1);
});

test('guests cannot mark notifications read', function () {
    $this->post(route('notifications.read-all'))->assertRedirect(route('login'));
});

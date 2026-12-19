<?php

use App\Models\Transaction;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function transactionPayload(array $overrides = []): array
{
    return [
        'title' => 'Monthly salary',
        'type' => 'income',
        'amount' => '1500',
        'category' => 'Salary',
        'transaction_date' => '2026-12-01',
        'notes' => 'December pay',
        ...$overrides,
    ];
}

test('finance index lists current users transactions with totals and filters', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    Transaction::factory()->for($user)->income()->create([
        'title' => 'Monthly salary',
        'amount' => '1000.00',
        'category' => 'Salary',
        'transaction_date' => '2026-12-01',
    ]);
    Transaction::factory()->for($user)->expense()->create([
        'title' => 'Weekly groceries',
        'amount' => '200.00',
        'category' => 'Food',
        'transaction_date' => '2026-12-02',
    ]);
    Transaction::factory()->for($user)->expense()->create([
        'title' => 'Bus pass',
        'amount' => '50.00',
        'category' => 'Transport',
        'transaction_date' => '2026-12-03',
    ]);
    Transaction::factory()->for($otherUser)->income()->create([
        'amount' => '5000.00',
        'category' => 'Salary',
    ]);
    $this->actingAs($user);

    $this->get(route('transactions.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('transactions/index')
            ->has('transactions.data', 3)
            ->where('summary.income', 1000)
            ->where('summary.expenses', 250)
            ->where('summary.balance', 750)
            ->where('categories', ['Food', 'Salary', 'Transport']));

    $this->get(route('transactions.index', ['search' => 'groceries']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('transactions.data', 1)
            ->where('transactions.data.0.title', 'Weekly groceries')
            ->where('summary.income', 0)
            ->where('summary.expenses', 200)
            ->where('summary.balance', -200));

    $this->get(route('transactions.index', ['type' => 'income']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('transactions.data', 1)
            ->where('transactions.data.0.title', 'Monthly salary')
            ->where('summary.income', 1000)
            ->where('summary.expenses', 0)
            ->where('summary.balance', 1000));

    $this->get(route('transactions.index', ['category' => 'Food']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('transactions.data', 1)
            ->where('transactions.data.0.title', 'Weekly groceries'));
});

test('a transaction can be created and updated by its owner', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('transactions.store'), transactionPayload());

    $transaction = Transaction::firstWhere('title', 'Monthly salary');

    expect($transaction)->not->toBeNull();
    expect($transaction->type->value)->toBe('income');
    $response->assertRedirect(route('transactions.show', $transaction));

    $update = $this->put(route('transactions.update', $transaction), [
        'title' => 'Freelance payment',
        'type' => 'expense',
        'amount' => '75',
    ]);

    $update->assertRedirect(route('transactions.show', $transaction));
    $this->assertDatabaseHas('transactions', [
        'id' => $transaction->id,
        'title' => 'Freelance payment',
        'type' => 'expense',
        'amount' => '75.00',
    ]);
});

test('transaction validation rejects invalid input', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('transactions.store'), transactionPayload([
        'title' => '',
        'type' => 'transfer',
        'amount' => '0',
        'category' => str_repeat('a', 51),
        'transaction_date' => '',
    ]));

    $response->assertInvalid(['title', 'type', 'amount', 'category', 'transaction_date']);
    $this->assertDatabaseCount('transactions', 0);
});

test('transaction amounts must be whole rupiah', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->post(route('transactions.store'), transactionPayload([
        'amount' => '100.50',
    ]))->assertInvalid('amount');

    $this->assertDatabaseCount('transactions', 0);
});

test('another user cannot view modify or delete a transaction', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $transaction = Transaction::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->get(route('transactions.show', $transaction))->assertForbidden();
    $this->put(route('transactions.update', $transaction), ['title' => 'Hacked'])->assertForbidden();
    $this->delete(route('transactions.destroy', $transaction))->assertForbidden();

    $this->assertDatabaseHas('transactions', [
        'id' => $transaction->id,
        'title' => $transaction->title,
    ]);
});

test('deleting a transaction soft deletes it and undo restores it', function () {
    $user = User::factory()->create();
    $transaction = Transaction::factory()->for($user)->create();
    $this->actingAs($user)->from(route('transactions.index'));

    $this->delete(route('transactions.destroy', $transaction))
        ->assertRedirect(route('transactions.index'));

    $this->assertSoftDeleted($transaction);

    $undoUrl = session('inertia.flash_data.toast.action.url');

    $this->post($undoUrl)->assertRedirect(route('transactions.index'));

    $this->assertNotSoftDeleted($transaction);
});

test('guests cannot access finance', function () {
    $this->get(route('transactions.index'))->assertRedirect(route('login'));
});

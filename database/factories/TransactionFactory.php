<?php

namespace Database\Factories;

use App\Enums\TransactionType;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Transaction>
 */
class TransactionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(3),
            'type' => TransactionType::Expense->value,
            'amount' => fake()->randomFloat(2, 5, 500),
            'category' => fake()->randomElement(['Food', 'Transport', 'Bills', 'Personal']),
            'transaction_date' => now()->toDateString(),
            'notes' => fake()->sentence(),
        ];
    }

    public function income(): static
    {
        return $this->state(fn (array $attributes): array => [
            'type' => TransactionType::Income->value,
        ]);
    }

    public function expense(): static
    {
        return $this->state(fn (array $attributes): array => [
            'type' => TransactionType::Expense->value,
        ]);
    }
}

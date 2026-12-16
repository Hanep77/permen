<?php

namespace Database\Factories;

use App\Enums\Priority;
use App\Enums\TodoStatus;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Todo>
 */
class TodoFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'project_id' => null,
            'goal_id' => null,
            'learning_item_id' => null,
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'status' => TodoStatus::Todo->value,
            'priority' => Priority::Medium->value,
            'due_date' => now()->addDays(3),
            'completed_at' => null,
        ];
    }

    public function completed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => TodoStatus::Completed->value,
            'completed_at' => now(),
        ]);
    }

    public function overdue(): static
    {
        return $this->state(fn (array $attributes): array => [
            'due_date' => now()->subDay(),
        ]);
    }

    public function dueToday(): static
    {
        return $this->state(fn (array $attributes): array => [
            'due_date' => now()->startOfDay(),
        ]);
    }
}

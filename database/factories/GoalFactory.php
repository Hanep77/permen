<?php

namespace Database\Factories;

use App\Enums\GoalStatus;
use App\Models\Goal;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Goal>
 */
class GoalFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'status' => GoalStatus::Active->value,
            'start_date' => now()->toDateString(),
            'target_date' => now()->addMonth()->toDateString(),
            'completed_at' => null,
        ];
    }

    public function draft(): static
    {
        return $this->state(fn (array $attributes): array => ['status' => GoalStatus::Draft->value]);
    }

    public function completed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => GoalStatus::Completed->value,
            'completed_at' => now(),
        ]);
    }
}

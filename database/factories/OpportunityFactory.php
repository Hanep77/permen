<?php

namespace Database\Factories;

use App\Enums\EstimatedValue;
use App\Enums\OpportunityStatus;
use App\Enums\Priority;
use App\Models\Opportunity;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Opportunity>
 */
class OpportunityFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'goal_id' => null,
            'project_id' => null,
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'status' => OpportunityStatus::New->value,
            'source' => fake()->word(),
            'priority' => Priority::Medium->value,
            'estimated_value' => EstimatedValue::Medium->value,
            'next_action' => fake()->sentence(),
            'due_date' => now()->addWeek(),
        ];
    }

    public function overdue(): static
    {
        return $this->state(fn (array $attributes): array => [
            'due_date' => now()->subDay(),
        ]);
    }

    public function won(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => OpportunityStatus::Won->value,
        ]);
    }
}

<?php

namespace Database\Factories;

use App\Enums\LearningItemType;
use App\Models\LearningItem;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LearningItem>
 */
class LearningItemFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'goal_id' => null,
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'type' => fake()->randomElement(LearningItemType::values()),
            'start_at' => now(),
            'completed_at' => null,
        ];
    }
}

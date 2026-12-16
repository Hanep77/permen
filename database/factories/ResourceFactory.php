<?php

namespace Database\Factories;

use App\Enums\ResourceType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<resource>
 */
class ResourceFactory extends Factory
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
            'url' => fake()->url(),
            'type' => fake()->randomElement(ResourceType::values()),
        ];
    }
}

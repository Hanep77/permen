<?php

namespace Database\Factories;

use App\Enums\InboxItemStatus;
use App\Models\InboxItem;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<InboxItem>
 */
class InboxItemFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(3),
            'content' => fake()->paragraph(),
            'status' => InboxItemStatus::Unread->value,
            'processed_at' => null,
        ];
    }

    public function processed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => InboxItemStatus::Processed->value,
            'processed_at' => now(),
        ]);
    }
}

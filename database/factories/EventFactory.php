<?php

namespace Database\Factories;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Event>
 */
class EventFactory extends Factory
{
    public function definition(): array
    {
        $startsAt = now()->addDay()->setTime(18, 0);

        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'location' => fake()->optional()->city(),
            'url' => fake()->optional()->url(),
            'starts_at' => $startsAt,
            'ends_at' => $startsAt->copy()->addHour(),
            'all_day' => false,
        ];
    }

    public function past(): static
    {
        return $this->state(fn (array $attributes): array => [
            'starts_at' => now()->subDay(),
            'ends_at' => now()->subDay()->addHour(),
        ]);
    }
}

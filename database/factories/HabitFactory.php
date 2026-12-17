<?php

namespace Database\Factories;

use App\Enums\HabitFrequency;
use App\Enums\HabitStatus;
use App\Models\Habit;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Habit>
 */
class HabitFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'frequency' => HabitFrequency::Daily->value,
            'status' => HabitStatus::Active->value,
            'start_date' => now()->subMonth()->toDateString(),
        ];
    }

    public function weekly(): static
    {
        return $this->state(fn (array $attributes): array => [
            'frequency' => HabitFrequency::Weekly->value,
        ]);
    }

    public function paused(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => HabitStatus::Paused->value,
        ]);
    }
}

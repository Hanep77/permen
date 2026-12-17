<?php

namespace Database\Factories;

use App\Models\Habit;
use App\Models\HabitCheckIn;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<HabitCheckIn>
 */
class HabitCheckInFactory extends Factory
{
    public function definition(): array
    {
        return [
            'habit_id' => Habit::factory(),
            'date' => now()->toDateString(),
        ];
    }
}

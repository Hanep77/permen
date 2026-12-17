<?php

namespace Database\Factories;

use App\Enums\ScheduleRecurrence;
use App\Models\Schedule;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Schedule>
 */
class ScheduleFactory extends Factory
{
    public function definition(): array
    {
        $startsAt = now()->addDay()->setTime(9, 0);

        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'location' => fake()->optional()->city(),
            'starts_at' => $startsAt,
            'ends_at' => $startsAt->copy()->addHour(),
            'all_day' => false,
            'recurrence' => ScheduleRecurrence::None->value,
            'recurrence_interval' => 1,
            'recurrence_days' => null,
            'recurrence_month_day' => null,
            'recurrence_ends_at' => null,
        ];
    }
}

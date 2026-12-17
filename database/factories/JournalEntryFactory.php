<?php

namespace Database\Factories;

use App\Enums\JournalMood;
use App\Models\JournalEntry;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<JournalEntry>
 */
class JournalEntryFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'entry_date' => now()->toDateString(),
            'title' => fake()->sentence(3),
            'content' => fake()->paragraph(),
            'mood' => fake()->optional()->randomElement(JournalMood::values()),
        ];
    }
}

<?php

namespace Database\Factories;

use App\Models\Person;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Person>
 */
class PersonFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->name(),
            'relationship' => fake()->randomElement(['Friend', 'Family', 'Colleague', 'Mentor']),
            'email' => fake()->safeEmail(),
            'phone' => fake()->phoneNumber(),
            'birthday' => fake()->date(),
            'last_contacted_at' => fake()->date(),
            'notes' => fake()->paragraph(),
        ];
    }
}

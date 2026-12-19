<?php

namespace Database\Factories;

use App\Enums\QuestionDifficulty;
use App\Models\Question;
use App\Models\QuestionBank;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Question>
 */
class QuestionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'question_bank_id' => QuestionBank::factory(),
            'question' => fake()->sentence().'?',
            'answer' => fake()->sentence(),
            'explanation' => fake()->paragraph(),
            'difficulty' => QuestionDifficulty::Medium->value,
        ];
    }

    public function easy(): static
    {
        return $this->state(fn (array $attributes): array => [
            'difficulty' => QuestionDifficulty::Easy->value,
        ]);
    }

    public function hard(): static
    {
        return $this->state(fn (array $attributes): array => [
            'difficulty' => QuestionDifficulty::Hard->value,
        ]);
    }
}

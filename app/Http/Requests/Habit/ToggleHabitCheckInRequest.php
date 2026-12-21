<?php

namespace App\Http\Requests\Habit;

use App\Models\Habit;
use Illuminate\Foundation\Http\FormRequest;

class ToggleHabitCheckInRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $habit = $this->route('habit');
        $today = now()->toDateString();

        $rules = [
            'date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:'.$today],
        ];

        if ($habit instanceof Habit) {
            $rules['date'][] = 'after_or_equal:'.$habit->start_date->toDateString();
        }

        return $rules;
    }
}

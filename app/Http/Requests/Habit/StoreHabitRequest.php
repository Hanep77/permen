<?php

namespace App\Http\Requests\Habit;

use App\Enums\HabitFrequency;
use App\Enums\HabitStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreHabitRequest extends FormRequest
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
        return [
            'title' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'frequency' => ['required', Rule::in(HabitFrequency::values())],
            'status' => ['required', Rule::in(HabitStatus::values())],
            'start_date' => ['required', 'date'],
            'redirect' => ['nullable', Rule::in(['back', 'show'])],
        ];
    }
}

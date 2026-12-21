<?php

namespace App\Http\Requests\Schedule;

use App\Enums\ScheduleRecurrence;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreScheduleRequest extends FormRequest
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
            'location' => ['nullable', 'string', 'max:255'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'all_day' => ['sometimes', 'boolean'],
            'recurrence' => ['required', Rule::in(ScheduleRecurrence::values())],
            'recurrence_interval' => ['nullable', 'integer', 'min:1', 'max:52'],
            'recurrence_days' => ['nullable', 'array'],
            'recurrence_days.*' => ['integer', 'distinct', Rule::in([1, 2, 3, 4, 5, 6, 7])],
            'recurrence_month_day' => ['nullable', 'integer', Rule::in([...range(1, 31), -1])],
            'recurrence_ends_at' => ['nullable', 'date'],
            'redirect' => ['nullable', Rule::in(['back', 'show'])],
        ];
    }

    /**
     * @return list<callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (
                    $validator->errors()->has('starts_at')
                    || $validator->errors()->has('recurrence_ends_at')
                ) {
                    return;
                }

                $startsAt = $this->input('starts_at');
                $recurrenceEndsAt = $this->input('recurrence_ends_at');

                if (
                    is_string($startsAt)
                    && is_string($recurrenceEndsAt)
                    && $recurrenceEndsAt !== ''
                    && Carbon::parse($recurrenceEndsAt)->toDateString() < Carbon::parse($startsAt)->toDateString()
                ) {
                    $validator->errors()->add('recurrence_ends_at', 'The repeat until date must be on or after the start date.');
                }
            },
        ];
    }
}

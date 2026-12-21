<?php

namespace App\Http\Requests\Schedule;

use App\Enums\ScheduleRecurrence;
use App\Models\Schedule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateScheduleRequest extends FormRequest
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
            'title' => ['sometimes', 'required', 'string', 'max:100'],
            'description' => ['sometimes', 'nullable', 'string'],
            'location' => ['sometimes', 'nullable', 'string', 'max:255'],
            'starts_at' => ['sometimes', 'required', 'date'],
            'ends_at' => ['sometimes', 'nullable', 'date'],
            'all_day' => ['sometimes', 'boolean'],
            'recurrence' => ['sometimes', 'required', Rule::in(ScheduleRecurrence::values())],
            'recurrence_interval' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:52'],
            'recurrence_days' => ['nullable', 'array'],
            'recurrence_days.*' => ['integer', 'distinct', Rule::in([1, 2, 3, 4, 5, 6, 7])],
            'recurrence_month_day' => ['nullable', 'integer', Rule::in([...range(1, 31), -1])],
            'recurrence_ends_at' => ['nullable', 'date'],
        ];
    }

    /**
     * @return list<callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->has('starts_at')) {
                    return;
                }

                $schedule = $this->route('schedule');

                if (! $schedule instanceof Schedule) {
                    return;
                }

                $input = $this->all();
                $startsAt = array_key_exists('starts_at', $input) && $input['starts_at'] !== null
                    ? Carbon::parse((string) $input['starts_at'])
                    : $schedule->starts_at;

                if (! $validator->errors()->has('ends_at')) {
                    $endsAt = array_key_exists('ends_at', $input)
                        ? ($input['ends_at'] !== null && $input['ends_at'] !== ''
                            ? Carbon::parse((string) $input['ends_at'])
                            : null)
                        : $schedule->ends_at;

                    if ($endsAt !== null && $endsAt->lt($startsAt)) {
                        $validator->errors()->add('ends_at', 'The ends at field must be a date after or equal to starts at.');
                    }
                }

                if (! $validator->errors()->has('recurrence_ends_at')) {
                    $recurrenceEndsAt = array_key_exists('recurrence_ends_at', $input)
                        ? ($input['recurrence_ends_at'] !== null && $input['recurrence_ends_at'] !== ''
                            ? Carbon::parse((string) $input['recurrence_ends_at'])
                            : null)
                        : $schedule->recurrence_ends_at;

                    if (
                        $recurrenceEndsAt !== null
                        && $recurrenceEndsAt->toDateString() < $startsAt->toDateString()
                    ) {
                        $validator->errors()->add('recurrence_ends_at', 'The repeat until date must be on or after the start date.');
                    }
                }
            },
        ];
    }
}

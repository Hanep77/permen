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
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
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
                $endsAt = array_key_exists('ends_at', $input)
                    ? ($input['ends_at'] !== null && $input['ends_at'] !== ''
                        ? Carbon::parse((string) $input['ends_at'])
                        : null)
                    : $schedule->ends_at;

                if ($endsAt !== null && $endsAt->lt($startsAt)) {
                    $validator->errors()->add('ends_at', 'The ends at field must be a date after or equal to starts at.');
                }
            },
        ];
    }
}

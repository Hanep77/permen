<?php

namespace App\Http\Requests\Schedule;

use App\Models\Schedule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreScheduleExceptionRequest extends FormRequest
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
        $rules = [
            'date' => ['required', 'date_format:Y-m-d'],
        ];

        $schedule = $this->route('schedule');

        if ($schedule instanceof Schedule) {
            $rules['date'][] = 'after_or_equal:'.$schedule->starts_at->toDateString();

            if ($schedule->recurrence_ends_at !== null) {
                $rules['date'][] = 'before_or_equal:'.$schedule->recurrence_ends_at->toDateString();
            }

            $rules['date'][] = Rule::unique('schedule_exceptions', 'date')
                ->where('schedule_id', $schedule->id);
        }

        return $rules;
    }
}

<?php

namespace App\Http\Requests\Event;

use App\Models\Event;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Validator;

class UpdateEventRequest extends FormRequest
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
            'url' => ['sometimes', 'nullable', 'url', 'max:255'],
            'starts_at' => ['sometimes', 'required', 'date'],
            'ends_at' => ['sometimes', 'nullable', 'date'],
            'all_day' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return list<callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $event = $this->route('event');

                if (! $event instanceof Event) {
                    return;
                }

                $input = $this->all();
                $startsAt = array_key_exists('starts_at', $input) && $input['starts_at'] !== null
                    ? Carbon::parse((string) $input['starts_at'])
                    : $event->starts_at;
                $endsAt = array_key_exists('ends_at', $input)
                    ? ($input['ends_at'] !== null && $input['ends_at'] !== ''
                        ? Carbon::parse((string) $input['ends_at'])
                        : null)
                    : $event->ends_at;

                if ($endsAt !== null && $endsAt->lt($startsAt)) {
                    $validator->errors()->add('ends_at', 'The ends at field must be after or equal to starts at.');
                }
            },
        ];
    }
}

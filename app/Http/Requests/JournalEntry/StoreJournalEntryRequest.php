<?php

namespace App\Http\Requests\JournalEntry;

use App\Enums\JournalMood;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreJournalEntryRequest extends FormRequest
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
            'entry_date' => ['required', 'date'],
            'title' => ['required', 'string', 'max:100'],
            'content' => ['required', 'string'],
            'mood' => ['nullable', Rule::in(JournalMood::values())],
            'redirect' => ['nullable', Rule::in(['back', 'show'])],
        ];
    }
}

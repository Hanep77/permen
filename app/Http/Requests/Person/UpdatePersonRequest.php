<?php

namespace App\Http\Requests\Person;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePersonRequest extends FormRequest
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
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'relationship' => ['sometimes', 'nullable', 'string', 'max:100'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'birthday' => ['sometimes', 'nullable', 'date'],
            'last_contacted_at' => ['sometimes', 'nullable', 'date'],
            'notes' => ['sometimes', 'nullable', 'string'],
            'contacts' => ['sometimes', 'nullable', 'array'],
            'contacts.*' => ['array'],
            'contacts.*.label' => ['required', 'string', 'max:50'],
            'contacts.*.value' => ['required', 'string', 'max:255'],
        ];
    }
}

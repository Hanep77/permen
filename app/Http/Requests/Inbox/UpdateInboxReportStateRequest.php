<?php

namespace App\Http\Requests\Inbox;

use Illuminate\Foundation\Http\FormRequest;

class UpdateInboxReportStateRequest extends FormRequest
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
            'key' => ['required', 'string', 'max:191'],
            'read' => ['nullable', 'boolean'],
            'archived' => ['nullable', 'boolean'],
        ];
    }
}

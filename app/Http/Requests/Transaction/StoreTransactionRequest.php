<?php

namespace App\Http\Requests\Transaction;

use App\Enums\TransactionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTransactionRequest extends FormRequest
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
            'type' => ['required', Rule::in(TransactionType::values())],
            'amount' => ['required', 'integer', 'min:1', 'max:999999999'],
            'category' => ['nullable', 'string', 'max:50'],
            'transaction_date' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
            'redirect' => ['nullable', Rule::in(['back', 'show'])],
        ];
    }
}

<?php

namespace App\Http\Requests\Question;

use App\Enums\QuestionDifficulty;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateQuestionRequest extends FormRequest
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
            'question' => ['sometimes', 'required', 'string'],
            'answer' => ['sometimes', 'required', 'string'],
            'explanation' => ['sometimes', 'nullable', 'string'],
            'difficulty' => ['sometimes', 'required', Rule::in(QuestionDifficulty::values())],
        ];
    }
}

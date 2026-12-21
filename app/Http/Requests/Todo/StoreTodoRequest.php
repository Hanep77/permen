<?php

namespace App\Http\Requests\Todo;

use App\Enums\Priority;
use App\Enums\TodoStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTodoRequest extends FormRequest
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
            'project_id' => ['nullable', Rule::exists('projects', 'id')->where('user_id', $this->user()->id)->whereNull('deleted_at')],
            'goal_id' => ['nullable', Rule::exists('goals', 'id')->where('user_id', $this->user()->id)->whereNull('deleted_at')],
            'learning_item_id' => ['nullable', Rule::exists('learning_items', 'id')->where('user_id', $this->user()->id)->whereNull('deleted_at')],
            'context' => ['nullable', Rule::in(['independent', 'project', 'goal', 'learning_item'])],
            'title' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'status' => ['required', Rule::in(TodoStatus::values())],
            'priority' => ['required', Rule::in(Priority::values())],
            'due_date' => ['required', 'date'],
            'redirect' => ['nullable', Rule::in(['back', 'show', 'parent'])],
        ];
    }
}

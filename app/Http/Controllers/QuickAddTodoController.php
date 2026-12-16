<?php

namespace App\Http\Controllers;

use App\Enums\TodoStatus;
use App\Models\Todo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class QuickAddTodoController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:100'],
        ]);

        Todo::create([
            'user_id' => $request->user()->id,
            'title' => $validated['title'],
            'description' => null,
            'status' => TodoStatus::Todo,
            'priority' => 'medium',
            'due_date' => now()->startOfDay(),
        ]);

        return back()->with('success', 'Todo added successfully.');
    }
}

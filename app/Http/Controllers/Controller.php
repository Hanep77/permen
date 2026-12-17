<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Support\Str;
use Inertia\Inertia;

abstract class Controller
{
    use AuthorizesRequests;

    protected function flashUndo(string $message, string $resource, int $id): void
    {
        Inertia::flash('toast', [
            'id' => (string) Str::uuid(),
            'type' => 'success',
            'message' => $message,
            'action' => [
                'label' => 'Undo',
                'url' => route('restore', ['resource' => $resource, 'id' => $id], false),
            ],
        ]);
    }
}

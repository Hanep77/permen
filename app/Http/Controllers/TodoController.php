<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Enums\TodoStatus;
use App\Http\Requests\Todo\BulkUpdateTodosRequest;
use App\Http\Requests\Todo\StoreTodoRequest;
use App\Http\Requests\Todo\UpdateTodoRequest;
use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Project;
use App\Models\Todo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class TodoController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'status' => request()->string('status')->toString(),
            'priority' => request()->string('priority')->toString(),
            'project_id' => request()->string('project_id')->toString(),
            'goal_id' => request()->string('goal_id')->toString(),
            'learning_item_id' => request()->string('learning_item_id')->toString(),
            'scope' => request()->string('scope')->toString(),
        ];

        $todosQuery = Todo::with(['project', 'goal', 'learningItem', 'user'])
            ->where('user_id', request()->user()->id);
        $this->applyScopeFilter($todosQuery, $filters['scope'], ['project_id', 'goal_id', 'learning_item_id']);
        $this->applySearchFilter($todosQuery, $filters['search'], ['title', 'description']);
        $this->applyExactFilter($todosQuery, 'status', $filters['status']);
        $this->applyExactFilter($todosQuery, 'priority', $filters['priority']);
        $this->applyExactFilter($todosQuery, 'project_id', $filters['project_id']);
        $this->applyExactFilter($todosQuery, 'goal_id', $filters['goal_id']);
        $this->applyExactFilter($todosQuery, 'learning_item_id', $filters['learning_item_id']);

        $todos = $todosQuery->latest()->paginate(10)->withQueryString();

        return Inertia::render('todos/index', [
            'todos' => $todos,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        $userId = request()->user()->id;

        $project = request()->filled('project_id')
            ? Project::where('user_id', $userId)->find(request()->query('project_id'), ['id', 'title'])
            : null;

        $goal = request()->filled('goal_id')
            ? Goal::where('user_id', $userId)->find(request()->query('goal_id'), ['id', 'title'])
            : null;

        $learningItem = request()->filled('learning_item_id')
            ? LearningItem::where('user_id', $userId)->find(request()->query('learning_item_id'), ['id', 'title'])
            : null;

        return Inertia::render('todos/create', [
            'preset' => [
                'project' => $project,
                'goal' => $goal,
                'learningItem' => $learningItem,
            ],
            ...$this->parentOptions($userId),
        ]);
    }

    public function options(): JsonResponse
    {
        return response()->json($this->parentOptions(request()->user()->id));
    }

    public function store(StoreTodoRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        $context = $validated['context'] ?? 'independent';
        unset($validated['context'], $validated['redirect']);

        if ($context === 'independent') {
            $validated['project_id'] = null;
            $validated['goal_id'] = null;
            $validated['learning_item_id'] = null;
        }

        $todo = Todo::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Todo created successfully.');
        }

        $parentTargets = [
            'project' => $todo->project_id ? ['projects.todos', $todo->project_id] : null,
            'goal' => $todo->goal_id ? ['goals.todos', $todo->goal_id] : null,
            'learning_item' => $todo->learning_item_id ? ['learning-items.todos', $todo->learning_item_id] : null,
        ];

        foreach (array_unique([$context, 'project', 'goal', 'learning_item']) as $key) {
            if (! empty($parentTargets[$key])) {
                return redirect()->route(...$parentTargets[$key])
                    ->with('success', 'Todo created successfully.');
            }
        }

        return redirect()->route('todos.show', $todo)
            ->with('success', 'Todo created successfully.');
    }

    public function show(Todo $todo): Response
    {
        $this->authorize('view', $todo);

        $todo->load(['project', 'goal', 'learningItem', 'user']);

        return Inertia::render('todos/show', [
            'todo' => $todo,
        ]);
    }

    public function edit(Todo $todo): Response
    {
        $this->authorize('update', $todo);

        $projects = Project::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        $goals = Goal::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        $learningItems = LearningItem::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        return Inertia::render('todos/edit', [
            'todo' => $todo,
            'projects' => $projects,
            'goals' => $goals,
            'learningItems' => $learningItems,
        ]);
    }

    public function update(UpdateTodoRequest $request, Todo $todo): RedirectResponse
    {
        $this->authorize('update', $todo);

        $validated = $request->validated();

        $isStatusToggle = count($validated) === 1 && array_key_exists('status', $validated);

        if (array_key_exists('status', $validated)) {
            $validated['completed_at'] = $validated['status'] === TodoStatus::Completed->value
                ? ($validated['completed_at'] ?? now())
                : null;
        }

        $todo->update($validated);

        if ($isStatusToggle) {
            return back()->with('success', 'Todo updated successfully.');
        }

        return redirect()->route('todos.show', $todo)
            ->with('success', 'Todo updated successfully.');
    }

    public function bulkUpdate(BulkUpdateTodosRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $status = TodoStatus::from($validated['status']);

        $todos = Todo::where('user_id', $request->user()->id)
            ->whereIn('id', $validated['ids'])
            ->get();

        $snapshot = $todos->map(fn (Todo $todo): array => [
            'id' => $todo->id,
            'status' => $todo->status->value,
            'completed_at' => $todo->completed_at?->toIso8601String(),
        ])->all();

        Todo::where('user_id', $request->user()->id)
            ->whereIn('id', $validated['ids'])
            ->update([
                'status' => $status,
                'completed_at' => $status === TodoStatus::Completed ? now() : null,
                'updated_at' => now(),
            ]);

        if ($snapshot !== []) {
            $token = Str::uuid()->toString();
            session()->put("todo_bulk_undo.{$token}", $snapshot);

            Inertia::flash('toast', [
                'id' => (string) Str::uuid(),
                'type' => 'success',
                'message' => 'Todos updated successfully.',
                'action' => [
                    'label' => 'Undo',
                    'url' => route('todos.bulk-undo', $token, false),
                ],
            ]);
        }

        return back();
    }

    public function bulkUndo(Request $request, string $token): RedirectResponse
    {
        $snapshot = session()->pull("todo_bulk_undo.{$token}");

        abort_unless(is_array($snapshot), 404);

        foreach ($snapshot as $entry) {
            $status = TodoStatus::tryFrom($entry['status'] ?? '');

            if ($status === null) {
                continue;
            }

            $todo = Todo::query()
                ->where('user_id', $request->user()->id)
                ->whereKey($entry['id'] ?? null)
                ->first();

            if ($todo === null) {
                continue;
            }

            $todo->update([
                'status' => $status,
                'completed_at' => $entry['completed_at'] ?? null,
            ]);
        }

        Inertia::flash('toast', [
            'id' => (string) Str::uuid(),
            'type' => 'success',
            'message' => 'Todos restored.',
        ]);

        return back();
    }

    public function destroy(Todo $todo): RedirectResponse
    {
        $this->authorize('delete', $todo);

        $parentTarget = match (true) {
            $todo->project_id !== null && Project::whereKey($todo->project_id)->exists() => ['projects.todos', $todo->project_id],
            $todo->goal_id !== null && Goal::whereKey($todo->goal_id)->exists() => ['goals.todos', $todo->goal_id],
            $todo->learning_item_id !== null && LearningItem::whereKey($todo->learning_item_id)->exists() => ['learning-items.todos', $todo->learning_item_id],
            default => null,
        };

        $todo->deleteWithChildren();

        $this->flashUndo('Todo deleted.', 'todos', $todo->id);

        if ($parentTarget !== null) {
            return redirect()->route(...$parentTarget);
        }

        return redirect()->route('todos.index');
    }

    /**
     * @return array{projects: mixed, goals: mixed, learningItems: mixed}
     */
    private function parentOptions(int $userId): array
    {
        return [
            'projects' => Project::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
            'goals' => Goal::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
            'learningItems' => LearningItem::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
        ];
    }
}

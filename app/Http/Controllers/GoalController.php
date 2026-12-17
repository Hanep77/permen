<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\Goal\StoreGoalRequest;
use App\Http\Requests\Goal\UpdateGoalRequest;
use App\Models\Goal;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class GoalController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'status' => request()->string('status')->toString(),
        ];

        $goalsQuery = Goal::with('user')->where('user_id', request()->user()->id);
        $this->applySearchFilter($goalsQuery, $filters['search'], ['title', 'description']);
        $this->applyExactFilter($goalsQuery, 'status', $filters['status']);

        $goals = $goalsQuery->latest()->paginate(10)->withQueryString();

        return Inertia::render('goals/index', [
            'goals' => $goals,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('goals/create');
    }

    public function store(StoreGoalRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);

        $goal = Goal::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Goal created successfully.');
        }

        return redirect()->route('goals.show', $goal)
            ->with('success', 'Goal created successfully.');
    }

    public function show(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/show', [
            'goal' => $this->goalWithCounts($goal),
        ]);
    }

    public function projects(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/projects', [
            'goal' => $this->goalWithCounts($goal),
            'projects' => $goal->projects()->latest()->paginate(10),
        ]);
    }

    public function opportunities(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/opportunities', [
            'goal' => $this->goalWithCounts($goal),
            'opportunities' => $goal->opportunities()->latest()->paginate(10),
        ]);
    }

    public function notes(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/notes', [
            'goal' => $this->goalWithCounts($goal),
            'notes' => $goal->notes()->latest()->paginate(10),
        ]);
    }

    public function resources(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/resources', [
            'goal' => $this->goalWithCounts($goal),
            'resources' => $goal->resources()->latest()->paginate(10),
        ]);
    }

    public function todos(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/todos', [
            'goal' => $this->goalWithCounts($goal),
            'todos' => $goal->todos()
                ->with(['project', 'goal', 'learningItem'])
                ->latest()
                ->paginate(10),
        ]);
    }

    public function learningItems(Goal $goal): Response
    {
        $this->authorize('view', $goal);

        return Inertia::render('goals/learning-items', [
            'goal' => $this->goalWithCounts($goal),
            'learningItems' => $goal->learningItems()->latest()->paginate(10),
        ]);
    }

    public function edit(Goal $goal): Response
    {
        $this->authorize('update', $goal);

        return Inertia::render('goals/edit', [
            'goal' => $goal,
        ]);
    }

    public function update(UpdateGoalRequest $request, Goal $goal): RedirectResponse
    {
        $this->authorize('update', $goal);

        $goal->update($request->validated());

        return redirect()->route('goals.show', $goal)
            ->with('success', 'Goal updated successfully.');
    }

    public function destroy(Goal $goal): RedirectResponse
    {
        $this->authorize('delete', $goal);

        $goal->deleteWithChildren();

        $this->flashUndo('Goal deleted.', 'goals', $goal->id);

        return redirect()->route('goals.index');
    }

    private function goalWithCounts(Goal $goal): Goal
    {
        return $goal->load(['user'])
            ->loadCount(['projects', 'opportunities', 'notes', 'resources', 'todos', 'learningItems']);
    }
}

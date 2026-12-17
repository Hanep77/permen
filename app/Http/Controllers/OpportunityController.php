<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Enums\OpportunityStatus;
use App\Enums\ProjectStatus;
use App\Http\Requests\Opportunity\StoreOpportunityRequest;
use App\Http\Requests\Opportunity\UpdateOpportunityRequest;
use App\Models\Goal;
use App\Models\Opportunity;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class OpportunityController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'status' => request()->string('status')->toString(),
            'priority' => request()->string('priority')->toString(),
            'goal_id' => request()->string('goal_id')->toString(),
            'scope' => request()->string('scope')->toString(),
        ];

        $opportunitiesQuery = Opportunity::with(['goal', 'project', 'user'])
            ->where('user_id', request()->user()->id);
        $this->applyScopeFilter($opportunitiesQuery, $filters['scope'], ['goal_id']);
        $this->applySearchFilter($opportunitiesQuery, $filters['search'], ['title', 'description', 'source', 'next_action']);
        $this->applyExactFilter($opportunitiesQuery, 'status', $filters['status']);
        $this->applyExactFilter($opportunitiesQuery, 'priority', $filters['priority']);
        $this->applyExactFilter($opportunitiesQuery, 'goal_id', $filters['goal_id']);

        $opportunities = $opportunitiesQuery->latest()->paginate(10)->withQueryString();

        return Inertia::render('opportunities/index', [
            'opportunities' => $opportunities,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        $userId = request()->user()->id;

        $goal = request()->filled('goal_id')
            ? Goal::where('user_id', $userId)->find(request()->query('goal_id'), ['id', 'title'])
            : null;

        $goals = Goal::where('user_id', $userId)
            ->get(['id', 'title']);

        return Inertia::render('opportunities/create', [
            'goals' => $goals,
            'preset' => [
                'goal' => $goal,
            ],
        ]);
    }

    public function store(StoreOpportunityRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        $context = $validated['context'] ?? 'independent';
        unset($validated['context'], $validated['redirect']);

        if ($context === 'independent') {
            $validated['goal_id'] = null;
        }

        $opportunity = Opportunity::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Opportunity created successfully.');
        }

        if ($opportunity->goal_id) {
            return redirect()->route('goals.opportunities', $opportunity->goal_id)
                ->with('success', 'Opportunity created successfully.');
        }

        return redirect()->route('opportunities.show', $opportunity)
            ->with('success', 'Opportunity created successfully.');
    }

    public function show(Opportunity $opportunity): Response
    {
        $this->authorize('view', $opportunity);

        $opportunity->load(['goal', 'project', 'user']);

        return Inertia::render('opportunities/show', [
            'opportunity' => $opportunity,
        ]);
    }

    public function edit(Opportunity $opportunity): Response
    {
        $this->authorize('update', $opportunity);

        $goals = Goal::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        return Inertia::render('opportunities/edit', [
            'opportunity' => $opportunity,
            'goals' => $goals,
        ]);
    }

    public function update(UpdateOpportunityRequest $request, Opportunity $opportunity): RedirectResponse
    {
        $this->authorize('update', $opportunity);

        $opportunity->update($request->validated());

        return redirect()->route('opportunities.show', $opportunity)
            ->with('success', 'Opportunity updated successfully.');
    }

    public function convert(Opportunity $opportunity): RedirectResponse
    {
        $this->authorize('update', $opportunity);

        if ($opportunity->project_id !== null) {
            return redirect()->route('projects.show', $opportunity->project_id)
                ->with('success', 'Opportunity has already been converted.');
        }

        $project = DB::transaction(function () use ($opportunity): Project {
            $startDate = now()->startOfDay();
            $dueDate = $opportunity->due_date;
            $targetDate = $dueDate !== null && $dueDate->greaterThanOrEqualTo($startDate)
                ? $dueDate->toDateString()
                : $startDate->copy()->addMonth()->toDateString();

            $project = Project::create([
                'user_id' => $opportunity->user_id,
                'goal_id' => $opportunity->goal_id,
                'title' => $opportunity->title,
                'description' => $opportunity->description ?? '',
                'status' => ProjectStatus::Active,
                'start_date' => $startDate->toDateString(),
                'target_date' => $targetDate,
            ]);

            $opportunity->update([
                'project_id' => $project->id,
                'status' => OpportunityStatus::Won,
            ]);

            return $project;
        });

        return redirect()->route('projects.show', $project)
            ->with('success', 'Opportunity converted to project successfully.');
    }

    public function destroy(Opportunity $opportunity): RedirectResponse
    {
        $this->authorize('delete', $opportunity);

        $goalId = $opportunity->goal_id;

        $opportunity->deleteWithChildren();

        $this->flashUndo('Opportunity deleted.', 'opportunities', $opportunity->id);

        if ($goalId !== null && Goal::whereKey($goalId)->exists()) {
            return redirect()->route('goals.opportunities', $goalId);
        }

        return redirect()->route('opportunities.index');
    }
}

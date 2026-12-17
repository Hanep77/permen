<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\Resource\StoreResourceRequest;
use App\Http\Requests\Resource\UpdateResourceRequest;
use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Project;
use App\Models\Resource;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ResourceController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'type' => request()->string('type')->toString(),
            'project_id' => request()->string('project_id')->toString(),
            'goal_id' => request()->string('goal_id')->toString(),
            'learning_item_id' => request()->string('learning_item_id')->toString(),
            'scope' => request()->string('scope')->toString(),
        ];

        $resourcesQuery = Resource::with(['project', 'goal', 'learningItem', 'user'])
            ->where('user_id', request()->user()->id);
        $this->applyScopeFilter($resourcesQuery, $filters['scope'], ['project_id', 'goal_id', 'learning_item_id']);
        $this->applySearchFilter($resourcesQuery, $filters['search'], ['title', 'description', 'url']);
        $this->applyExactFilter($resourcesQuery, 'type', $filters['type']);
        $this->applyExactFilter($resourcesQuery, 'project_id', $filters['project_id']);
        $this->applyExactFilter($resourcesQuery, 'goal_id', $filters['goal_id']);
        $this->applyExactFilter($resourcesQuery, 'learning_item_id', $filters['learning_item_id']);

        $resources = $resourcesQuery->latest()->paginate(10)->withQueryString();

        return Inertia::render('resources/index', [
            'resources' => $resources,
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

        return Inertia::render('resources/create', [
            'preset' => [
                'project' => $project,
                'goal' => $goal,
                'learningItem' => $learningItem,
            ],
            'projects' => Project::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
            'goals' => Goal::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
            'learningItems' => LearningItem::where('user_id', $userId)->orderBy('title')->get(['id', 'title']),
        ]);
    }

    public function store(StoreResourceRequest $request): RedirectResponse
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

        $resource = Resource::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Resource created successfully.');
        }

        $parentTargets = [
            'project' => $resource->project_id ? ['projects.resources', $resource->project_id] : null,
            'goal' => $resource->goal_id ? ['goals.resources', $resource->goal_id] : null,
            'learning_item' => $resource->learning_item_id ? ['learning-items.resources', $resource->learning_item_id] : null,
        ];

        foreach (array_unique([$context, 'project', 'goal', 'learning_item']) as $key) {
            if (! empty($parentTargets[$key])) {
                return redirect()->route(...$parentTargets[$key])
                    ->with('success', 'Resource created successfully.');
            }
        }

        return redirect()->route('resources.show', $resource)
            ->with('success', 'Resource created successfully.');
    }

    public function show(Resource $resource): Response
    {
        $this->authorize('view', $resource);

        $resource->load(['project', 'goal', 'learningItem', 'user']);

        return Inertia::render('resources/show', [
            'resource' => $resource,
        ]);
    }

    public function edit(Resource $resource): Response
    {
        $this->authorize('update', $resource);

        $projects = Project::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        $goals = Goal::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        $learningItems = LearningItem::where('user_id', request()->user()->id)
            ->get(['id', 'title']);

        return Inertia::render('resources/edit', [
            'resource' => $resource,
            'projects' => $projects,
            'goals' => $goals,
            'learningItems' => $learningItems,
        ]);
    }

    public function update(UpdateResourceRequest $request, Resource $resource): RedirectResponse
    {
        $this->authorize('update', $resource);

        $resource->update($request->validated());

        return redirect()->route('resources.show', $resource)
            ->with('success', 'Resource updated successfully.');
    }

    public function destroy(Resource $resource): RedirectResponse
    {
        $this->authorize('delete', $resource);

        $projectId = $resource->project_id;
        $goalId = $resource->goal_id;
        $learningItemId = $resource->learning_item_id;

        $resource->deleteWithChildren();

        $this->flashUndo('Resource deleted.', 'resources', $resource->id);

        if ($projectId !== null && Project::whereKey($projectId)->exists()) {
            return redirect()->route('projects.resources', $projectId);
        }

        if ($goalId !== null && Goal::whereKey($goalId)->exists()) {
            return redirect()->route('goals.resources', $goalId);
        }

        if ($learningItemId !== null && LearningItem::whereKey($learningItemId)->exists()) {
            return redirect()->route('learning-items.resources', $learningItemId);
        }

        return redirect()->route('resources.index');
    }
}

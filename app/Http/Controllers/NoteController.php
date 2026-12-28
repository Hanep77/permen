<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\Note\StoreNoteRequest;
use App\Http\Requests\Note\UpdateNoteRequest;
use App\Models\Goal;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NoteController extends Controller
{
    use AppliesIndexFilters;

    public function index(Request $request): Response
    {
        return Inertia::render('notes/index', $this->workspaceData($request));
    }

    public function create(): RedirectResponse
    {
        return redirect()->route('notes.index');
    }

    public function store(StoreNoteRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $context = $validated['context'] ?? 'independent';
        unset($validated['context']);

        if ($context === 'independent') {
            $validated['project_id'] = null;
            $validated['goal_id'] = null;
            $validated['learning_item_id'] = null;
        }

        $note = Note::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        $parentTargets = [
            'project' => $note->project_id ? ['projects.notes', $note->project_id] : null,
            'goal' => $note->goal_id ? ['goals.notes', $note->goal_id] : null,
            'learning_item' => $note->learning_item_id ? ['learning-items.notes', $note->learning_item_id] : null,
        ];

        foreach (array_unique([$context, 'project', 'goal', 'learning_item']) as $key) {
            if (! empty($parentTargets[$key])) {
                return redirect()->route(...$parentTargets[$key])
                    ->with('success', 'Note created successfully.');
            }
        }

        return redirect()->route('notes.show', $note)
            ->with('success', 'Note created successfully.');
    }

    public function show(Note $note): Response
    {
        $this->authorize('view', $note);

        $note->load(['project', 'goal', 'learningItem', 'user']);
        $userId = request()->user()->id;

        return Inertia::render('notes/show', [
            'note' => $note,
            ...$this->parentOptions($userId),
        ]);
    }

    public function edit(Note $note): RedirectResponse
    {
        $this->authorize('update', $note);

        return redirect()->route('notes.show', $note);
    }

    public function quickCreate(Request $request): RedirectResponse
    {
        $userId = $request->user()->id;
        $projectId = $request->integer('project_id');
        $goalId = $request->integer('goal_id');
        $learningItemId = $request->integer('learning_item_id');

        $project = $projectId > 0
            ? Project::where('user_id', $userId)->find($projectId)
            : null;

        $goal = $goalId > 0
            ? Goal::where('user_id', $userId)->find($goalId)
            : null;

        $learningItem = $learningItemId > 0
            ? LearningItem::where('user_id', $userId)->find($learningItemId)
            : null;

        $note = Note::create([
            'user_id' => $userId,
            'project_id' => $project?->id,
            'goal_id' => $goal?->id,
            'learning_item_id' => $learningItem?->id,
            'title' => 'Untitled',
            'content' => '',
        ]);

        return redirect()->route('notes.show', $note)
            ->with('success', 'Note created successfully.');
    }

    public function update(UpdateNoteRequest $request, Note $note): RedirectResponse|JsonResponse
    {
        $this->authorize('update', $note);

        $validated = $request->validated();

        foreach (['title', 'content'] as $field) {
            if (array_key_exists($field, $validated) && $validated[$field] === null) {
                $validated[$field] = '';
            }
        }

        $note->update($validated);

        if ($request->expectsJson()) {
            $note->load(['project', 'goal', 'learningItem', 'user']);

            return response()->json([
                'note' => $note,
                'saved_at' => now()->toIso8601String(),
            ]);
        }

        return redirect()->route('notes.show', $note)
            ->with('success', 'Note updated successfully.');
    }

    /**
     * @return array{notes: mixed, filters: array<string, string>}
     */
    private function workspaceData(Request $request): array
    {
        $filters = [
            'search' => $request->string('search')->trim()->toString(),
            'project_id' => $request->string('project_id')->toString(),
            'goal_id' => $request->string('goal_id')->toString(),
            'learning_item_id' => $request->string('learning_item_id')->toString(),
            'scope' => $request->string('scope')->toString(),
        ];

        $userId = $request->user()->id;
        $notesQuery = Note::with(['project', 'goal', 'learningItem', 'user'])->where('user_id', $userId);
        $this->applyScopeFilter($notesQuery, $filters['scope'], ['project_id', 'goal_id', 'learning_item_id']);
        $this->applySearchFilter($notesQuery, $filters['search'], ['title', 'content']);
        $this->applyExactFilter($notesQuery, 'project_id', $filters['project_id']);
        $this->applyExactFilter($notesQuery, 'goal_id', $filters['goal_id']);
        $this->applyExactFilter($notesQuery, 'learning_item_id', $filters['learning_item_id']);

        $notes = $notesQuery->latest('updated_at')->orderByDesc('id')->paginate(10)->withQueryString();

        return [
            'notes' => $notes,
            'filters' => $filters,
        ];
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

    public function destroy(Note $note): RedirectResponse
    {
        $this->authorize('delete', $note);

        $projectId = $note->project_id;
        $goalId = $note->goal_id;
        $learningItemId = $note->learning_item_id;

        $note->deleteWithChildren();

        $this->flashUndo('Note deleted.', 'notes', $note->id);

        if ($projectId !== null && Project::whereKey($projectId)->exists()) {
            return redirect()->route('projects.notes', $projectId);
        }

        if ($goalId !== null && Goal::whereKey($goalId)->exists()) {
            return redirect()->route('goals.notes', $goalId);
        }

        if ($learningItemId !== null && LearningItem::whereKey($learningItemId)->exists()) {
            return redirect()->route('learning-items.notes', $learningItemId);
        }

        return redirect()->route('notes.index');
    }
}

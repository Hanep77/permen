<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\InboxItem;
use App\Models\JournalEntry;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Person;
use App\Models\Project;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Models\Resource;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;

class RestoreController extends Controller
{
    /**
     * @var array<string, array{class: class-string, label: string}>
     */
    private array $resources = [
        'goals' => ['class' => Goal::class, 'label' => 'Goal'],
        'projects' => ['class' => Project::class, 'label' => 'Project'],
        'opportunities' => ['class' => Opportunity::class, 'label' => 'Opportunity'],
        'todos' => ['class' => Todo::class, 'label' => 'Todo'],
        'notes' => ['class' => Note::class, 'label' => 'Note'],
        'resources' => ['class' => Resource::class, 'label' => 'Resource'],
        'learning-items' => ['class' => LearningItem::class, 'label' => 'Learning item'],
        'schedules' => ['class' => Schedule::class, 'label' => 'Schedule'],
        'events' => ['class' => Event::class, 'label' => 'Event'],
        'journal' => ['class' => JournalEntry::class, 'label' => 'Journal entry'],
        'habits' => ['class' => Habit::class, 'label' => 'Habit'],
        'question-banks' => ['class' => QuestionBank::class, 'label' => 'Question bank'],
        'questions' => ['class' => Question::class, 'label' => 'Question'],
        'transactions' => ['class' => Transaction::class, 'label' => 'Transaction'],
        'people' => ['class' => Person::class, 'label' => 'Person'],
        'inbox-items' => ['class' => InboxItem::class, 'label' => 'Inbox item'],
    ];

    public function __invoke(Request $request, string $resource, int $id): RedirectResponse
    {
        $config = $this->resources[$resource] ?? abort(404);
        $modelClass = $config['class'];

        if ($modelClass === Question::class) {
            $model = Question::withTrashed()
                ->whereHas(
                    'questionBank',
                    fn (Builder $query) => $query->where('user_id', $request->user()->id),
                )
                ->findOrFail($id);
        } else {
            $model = $modelClass::withTrashed()
                ->where('user_id', $request->user()->id)
                ->findOrFail($id);
        }

        Gate::authorize('delete', $model);

        if ($model->trashed()) {
            $model->restoreWithChildren();
        }

        Inertia::flash('toast', [
            'id' => (string) Str::uuid(),
            'type' => 'success',
            'message' => $config['label'].' restored.',
        ]);

        return back();
    }
}

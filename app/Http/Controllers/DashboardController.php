<?php

namespace App\Http\Controllers;

use App\Enums\GoalStatus;
use App\Enums\HabitStatus;
use App\Enums\OpportunityStatus;
use App\Enums\ProjectStatus;
use App\Enums\ScheduleRecurrence;
use App\Enums\TodoStatus;
use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\JournalEntry;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Schedule;
use App\Models\Todo;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $userId = $request->user()->id;
        $startOfToday = now()->startOfDay();
        $endOfToday = now()->endOfDay();
        $endOfWeek = now()->addDays(7)->endOfDay();

        $openTodoStatuses = [TodoStatus::Todo->value, TodoStatus::InProgress->value];
        $closedOpportunityStatuses = [
            OpportunityStatus::Won->value,
            OpportunityStatus::Rejected->value,
            OpportunityStatus::Expired->value,
        ];
        $todoRelations = ['project:id,title', 'goal:id,title', 'learningItem:id,title'];

        $stats = [
            'active_goals' => Goal::where('user_id', $userId)->where('status', GoalStatus::Active)->count(),
            'active_projects' => Project::where('user_id', $userId)->where('status', ProjectStatus::Active)->count(),
            'open_todos' => Todo::where('user_id', $userId)->whereIn('status', $openTodoStatuses)->count(),
            'overdue_todos' => Todo::where('user_id', $userId)
                ->whereIn('status', $openTodoStatuses)
                ->whereNotNull('due_date')
                ->where('due_date', '<', $startOfToday)
                ->count(),
            'due_today' => Todo::where('user_id', $userId)
                ->whereIn('status', $openTodoStatuses)
                ->whereBetween('due_date', [$startOfToday, $endOfToday])
                ->count(),
            'open_opportunities' => Opportunity::where('user_id', $userId)
                ->whereNotIn('status', $closedOpportunityStatuses)
                ->count(),
        ];

        $focusTodos = Todo::with($todoRelations)
            ->where('user_id', $userId)
            ->whereIn('status', $openTodoStatuses)
            ->whereNotNull('due_date')
            ->where('due_date', '<=', $endOfToday)
            ->orderBy('due_date')
            ->orderBy('id')
            ->limit(8)
            ->get();

        $upcomingTodos = Todo::with($todoRelations)
            ->where('user_id', $userId)
            ->whereIn('status', $openTodoStatuses)
            ->whereBetween('due_date', [$endOfToday, $endOfWeek])
            ->whereDate('due_date', '>', $startOfToday->toDateString())
            ->orderBy('due_date')
            ->orderBy('id')
            ->limit(8)
            ->get();

        $activeProjects = Project::query()
            ->where('user_id', $userId)
            ->where('status', ProjectStatus::Active)
            ->with('goal:id,title')
            ->withCount([
                'todos as todos_count',
                'todos as completed_todos_count' => function (Builder $query): void {
                    $query->where('status', TodoStatus::Completed->value);
                },
            ])
            ->orderBy('target_date')
            ->orderBy('id')
            ->limit(6)
            ->get()
            ->map(fn (Project $project): array => [
                'id' => $project->id,
                'title' => $project->title,
                'goal' => $project->goal,
                'target_date' => $project->target_date?->toDateString(),
                'todos_count' => $project->todos_count,
                'completed_todos_count' => $project->completed_todos_count,
                'progress' => $project->todos_count > 0
                    ? (int) round($project->completed_todos_count / $project->todos_count * 100)
                    : null,
            ]);

        $activeGoals = Goal::query()
            ->where('user_id', $userId)
            ->where('status', GoalStatus::Active)
            ->withCount([
                'projects',
                'todos',
                'todos as completed_todos_count' => function (Builder $query): void {
                    $query->where('status', TodoStatus::Completed->value);
                },
            ])
            ->orderBy('target_date')
            ->orderBy('id')
            ->limit(5)
            ->get()
            ->map(fn (Goal $goal): array => [
                'id' => $goal->id,
                'title' => $goal->title,
                'target_date' => $goal->target_date?->toDateString(),
                'projects_count' => $goal->projects_count,
                'todos_count' => $goal->todos_count,
                'completed_todos_count' => $goal->completed_todos_count,
                'progress' => $goal->todos_count > 0
                    ? (int) round($goal->completed_todos_count / $goal->todos_count * 100)
                    : null,
            ]);

        $opportunityCounts = Opportunity::query()
            ->where('user_id', $userId)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $opportunityPipeline = collect(OpportunityStatus::cases())
            ->map(fn (OpportunityStatus $status): array => [
                'status' => $status->value,
                'label' => $status->label(),
                'count' => (int) ($opportunityCounts[$status->value] ?? 0),
            ])
            ->values();

        $dueOpportunities = Opportunity::query()
            ->where('user_id', $userId)
            ->whereNotIn('status', $closedOpportunityStatuses)
            ->whereNotNull('due_date')
            ->where('due_date', '<=', $endOfWeek)
            ->orderBy('due_date')
            ->limit(5)
            ->get(['id', 'title', 'status', 'priority', 'due_date']);

        $todayHabits = Habit::query()
            ->where('user_id', $userId)
            ->where('status', HabitStatus::Active)
            ->whereDate('start_date', '<=', $startOfToday->toDateString())
            ->with('checkIns')
            ->orderBy('title')
            ->limit(6)
            ->get()
            ->map(fn (Habit $habit): array => [
                'id' => $habit->id,
                'title' => $habit->title,
                'frequency' => $habit->frequency->value,
                'checked_today' => $habit->isCheckedInOn($startOfToday->toDateString()),
                'current_streak' => $habit->currentStreak(),
            ])
            ->values();

        $upcomingAgenda = collect()
            ->merge(
                Event::query()
                    ->where('user_id', $userId)
                    ->whereBetween('starts_at', [$startOfToday, $endOfWeek])
                    ->orderBy('starts_at')
                    ->limit(8)
                    ->get()
                    ->map(fn (Event $event): array => [
                        'type' => 'event',
                        'id' => $event->id,
                        'title' => $event->title,
                        'starts_at' => $event->starts_at->toIso8601String(),
                        'all_day' => $event->all_day,
                        'location' => $event->location,
                        'meta' => null,
                    ])
            )
            ->merge(
                Schedule::query()
                    ->where('user_id', $userId)
                    ->where('starts_at', '<=', $endOfWeek)
                    ->orderBy('starts_at')
                    ->get()
                    ->flatMap(function (Schedule $schedule) use ($startOfToday, $endOfWeek): array {
                        return collect($schedule->occurrencesBetween($startOfToday, $endOfWeek))
                            ->map(fn (CarbonInterface $occurrence): array => [
                                'type' => 'schedule',
                                'id' => $schedule->id,
                                'title' => $schedule->title,
                                'starts_at' => $occurrence->toIso8601String(),
                                'all_day' => $schedule->all_day,
                                'location' => $schedule->location,
                                'meta' => $schedule->recurrence !== ScheduleRecurrence::None
                                    ? $schedule->recurrence->label()
                                    : null,
                            ])
                            ->all();
                    })
            )
            ->sortBy('starts_at')
            ->take(8)
            ->values();

        $recentItems = collect()
            ->merge(
                Goal::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Goal $goal): array => [
                        'type' => 'goal',
                        'id' => $goal->id,
                        'title' => $goal->title,
                        'updated_at' => $goal->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                Project::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Project $project): array => [
                        'type' => 'project',
                        'id' => $project->id,
                        'title' => $project->title,
                        'updated_at' => $project->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                Todo::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Todo $todo): array => [
                        'type' => 'todo',
                        'id' => $todo->id,
                        'title' => $todo->title,
                        'updated_at' => $todo->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                Note::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Note $note): array => [
                        'type' => 'note',
                        'id' => $note->id,
                        'title' => $note->title,
                        'updated_at' => $note->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                JournalEntry::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (JournalEntry $entry): array => [
                        'type' => 'journal',
                        'id' => $entry->id,
                        'title' => $entry->title,
                        'updated_at' => $entry->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                Schedule::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Schedule $schedule): array => [
                        'type' => 'schedule',
                        'id' => $schedule->id,
                        'title' => $schedule->title,
                        'updated_at' => $schedule->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                Event::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Event $event): array => [
                        'type' => 'event',
                        'id' => $event->id,
                        'title' => $event->title,
                        'updated_at' => $event->updated_at?->toIso8601String(),
                    ])
            )
            ->merge(
                Habit::where('user_id', $userId)->latest('updated_at')->limit(5)->get(['id', 'title', 'updated_at'])
                    ->map(fn (Habit $habit): array => [
                        'type' => 'habit',
                        'id' => $habit->id,
                        'title' => $habit->title,
                        'updated_at' => $habit->updated_at?->toIso8601String(),
                    ])
            )
            ->sortByDesc('updated_at')
            ->take(8)
            ->values();

        return Inertia::render('dashboard', [
            'stats' => $stats,
            'focusTodos' => $focusTodos,
            'upcomingTodos' => $upcomingTodos,
            'activeProjects' => $activeProjects,
            'activeGoals' => $activeGoals,
            'opportunityPipeline' => $opportunityPipeline,
            'dueOpportunities' => $dueOpportunities,
            'todayHabits' => $todayHabits,
            'upcomingAgenda' => $upcomingAgenda,
            'recentItems' => $recentItems,
        ]);
    }
}

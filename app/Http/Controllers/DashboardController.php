<?php

namespace App\Http\Controllers;

use App\Enums\GoalStatus;
use App\Enums\OpportunityStatus;
use App\Enums\ProjectStatus;
use App\Enums\TodoStatus;
use App\Models\Goal;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Todo;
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
            'recentItems' => $recentItems,
        ]);
    }
}

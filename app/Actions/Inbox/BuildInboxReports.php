<?php

namespace App\Actions\Inbox;

use App\Enums\GoalStatus;
use App\Enums\HabitStatus;
use App\Enums\OpportunityStatus;
use App\Enums\ProjectStatus;
use App\Enums\TodoStatus;
use App\Enums\TransactionType;
use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\HabitCheckIn;
use App\Models\Opportunity;
use App\Models\Person;
use App\Models\Project;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class BuildInboxReports
{
    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    public function handle(User $user): array
    {
        $reports = [
            ...$this->briefingReports($user),
            ...$this->todoReports($user),
            ...$this->goalReports($user),
            ...$this->projectReports($user),
            ...$this->habitReports($user),
            ...$this->calendarReports($user),
            ...$this->financeReports($user),
            ...$this->peopleReports($user),
            ...$this->opportunityReports($user),
        ];

        $severityRank = ['urgent' => 0, 'warning' => 1, 'info' => 2];

        usort($reports, function (array $first, array $second) use ($severityRank): int {
            $occurredComparison = strcmp(
                (string) ($second['occurred_at'] ?? ''),
                (string) ($first['occurred_at'] ?? ''),
            );

            if ($occurredComparison !== 0) {
                return $occurredComparison;
            }

            $rankComparison = $severityRank[$first['severity']] <=> $severityRank[$second['severity']];

            return $rankComparison !== 0
                ? $rankComparison
                : strcmp($first['key'], $second['key']);
        });

        return $reports;
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function briefingReports(User $user): array
    {
        $now = now();
        $today = $now->toDateString();
        $openTodoStatuses = [TodoStatus::Completed->value, TodoStatus::Cancelled->value];
        $overdueTodos = Todo::where('user_id', $user->id)
            ->whereNotIn('status', $openTodoStatuses)
            ->whereNotNull('due_date')
            ->where('due_date', '<', $now)
            ->count();
        $todosDueToday = Todo::where('user_id', $user->id)
            ->whereNotIn('status', $openTodoStatuses)
            ->whereBetween('due_date', [$now->startOfDay(), $now->endOfDay()])
            ->count();
        $eventsToday = Event::where('user_id', $user->id)
            ->whereBetween('starts_at', [$now->startOfDay(), $now->endOfDay()])
            ->count();

        $parts = [];

        if ($overdueTodos > 0) {
            $parts[] = $overdueTodos.' overdue '.($overdueTodos === 1 ? 'todo' : 'todos');
        }

        if ($todosDueToday > 0) {
            $parts[] = $todosDueToday.' '.($todosDueToday === 1 ? 'todo' : 'todos').' due today';
        }

        if ($eventsToday > 0) {
            $parts[] = $eventsToday.' '.($eventsToday === 1 ? 'event' : 'events').' today';
        }

        return [[
            'key' => 'briefing:'.$today,
            'category' => 'briefing',
            'category_label' => 'Briefing',
            'title' => 'Daily briefing',
            'body' => $parts === []
                ? 'Nothing urgent is due today. A good moment to review your goals and projects.'
                : 'You have '.implode(', ', $parts).'.',
            'severity' => $overdueTodos > 0 ? 'warning' : 'info',
            'action_label' => 'Open dashboard',
            'action_url' => route('dashboard'),
            'occurred_at' => $now->copy()->startOfDay()->toIso8601String(),
        ]];
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function todoReports(User $user): array
    {
        $todos = Todo::where('user_id', $user->id)
            ->whereNotIn('status', [TodoStatus::Completed->value, TodoStatus::Cancelled->value])
            ->whereNotNull('due_date')
            ->where('due_date', '<', now())
            ->orderBy('due_date')
            ->limit(5)
            ->get();

        return array_values($todos->map(fn (Todo $todo): array => [
            'key' => 'todo:'.$todo->id.':overdue:'.($todo->due_date?->toDateString() ?? ''),
            'category' => 'todos',
            'category_label' => 'Execution',
            'title' => 'Overdue todo: '.$todo->title,
            'body' => 'Due '.$todo->due_date?->format('M j, Y').'. Priority: '.$todo->priority->label().'.',
            'severity' => 'urgent',
            'action_label' => 'View todo',
            'action_url' => route('todos.show', $todo),
            'occurred_at' => $todo->due_date?->toIso8601String(),
        ])->all());
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function goalReports(User $user): array
    {
        $today = now()->startOfDay();
        $horizon = $today->addDays(7);

        $goals = Goal::where('user_id', $user->id)
            ->where('status', GoalStatus::Active->value)
            ->whereNotNull('target_date')
            ->where('target_date', '<=', $horizon->toDateString())
            ->orderBy('target_date')
            ->limit(5)
            ->get();

        return array_values($goals->map(function (Goal $goal) use ($today): array {
            $isOverdue = $goal->target_date !== null && $goal->target_date->lt($today);
            $date = $goal->target_date?->toDateString() ?? '';

            return [
                'key' => 'goal:'.$goal->id.':deadline:'.$date,
                'category' => 'goals',
                'category_label' => 'Development',
                'title' => ($isOverdue ? 'Goal deadline passed: ' : 'Goal deadline approaching: ').$goal->title,
                'body' => 'Target date: '.$goal->target_date?->format('M j, Y').'.',
                'severity' => $isOverdue ? 'urgent' : 'warning',
                'action_label' => 'View goal',
                'action_url' => route('goals.show', $goal),
                'occurred_at' => $goal->target_date?->copy()->subDays(7)->toIso8601String(),
            ];
        })->all());
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function projectReports(User $user): array
    {
        $today = now()->startOfDay();
        $horizon = $today->addDays(7);

        $projects = Project::where('user_id', $user->id)
            ->where('status', ProjectStatus::Active->value)
            ->whereNotNull('target_date')
            ->where('target_date', '<=', $horizon->toDateString())
            ->orderBy('target_date')
            ->limit(5)
            ->get();

        return array_values($projects->map(function (Project $project) use ($today): array {
            $isOverdue = $project->target_date !== null && $project->target_date->lt($today);
            $date = $project->target_date?->toDateString() ?? '';

            return [
                'key' => 'project:'.$project->id.':deadline:'.$date,
                'category' => 'projects',
                'category_label' => 'Projects',
                'title' => ($isOverdue ? 'Project deadline passed: ' : 'Project deadline approaching: ').$project->title,
                'body' => 'Target date: '.$project->target_date?->format('M j, Y').'.',
                'severity' => $isOverdue ? 'urgent' : 'warning',
                'action_label' => 'View project',
                'action_url' => route('projects.show', $project),
                'occurred_at' => $project->target_date?->copy()->subDays(7)->toIso8601String(),
            ];
        })->all());
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function habitReports(User $user): array
    {
        $today = now()->toDateString();
        $activeHabits = Habit::where('user_id', $user->id)
            ->where('status', HabitStatus::Active->value)
            ->whereDate('start_date', '<=', $today)
            ->count();

        if ($activeHabits === 0) {
            return [];
        }

        $checkedHabits = HabitCheckIn::whereDate('date', $today)
            ->whereHas('habit', function (Builder $query) use ($user, $today): void {
                $query->where('user_id', $user->id)
                    ->where('status', HabitStatus::Active->value)
                    ->whereDate('start_date', '<=', $today);
            })
            ->count();

        return [[
            'key' => 'habits:'.$today,
            'category' => 'habits',
            'category_label' => 'Training',
            'title' => 'Daily training report',
            'body' => $checkedHabits.' of '.$activeHabits.' active habits checked in today.',
            'severity' => $checkedHabits < $activeHabits ? 'warning' : 'info',
            'action_label' => 'Open habits',
            'action_url' => route('habits.index'),
            'occurred_at' => now()->startOfDay()->toIso8601String(),
        ]];
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function calendarReports(User $user): array
    {
        $now = now();
        $today = $now->toDateString();
        $events = Event::where('user_id', $user->id)
            ->whereBetween('starts_at', [$now->startOfDay(), $now->endOfDay()])
            ->count();
        $schedules = Schedule::where('user_id', $user->id)
            ->whereDate('starts_at', $today)
            ->count();

        if ($events === 0 && $schedules === 0) {
            return [];
        }

        $parts = [];

        if ($events > 0) {
            $parts[] = $events.' '.($events === 1 ? 'event' : 'events');
        }

        if ($schedules > 0) {
            $parts[] = $schedules.' '.($schedules === 1 ? 'schedule' : 'schedules');
        }

        return [[
            'key' => 'calendar:'.$today,
            'category' => 'calendar',
            'category_label' => 'Calendar',
            'title' => 'Today\'s calendar',
            'body' => 'You have '.implode(' and ', $parts).' starting today.',
            'severity' => 'info',
            'action_label' => 'Open calendar',
            'action_url' => route('calendar.index'),
            'occurred_at' => now()->startOfDay()->toIso8601String(),
        ]];
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function financeReports(User $user): array
    {
        $startOfMonth = now()->startOfMonth();
        $endOfMonth = now()->endOfMonth();
        $query = Transaction::where('user_id', $user->id)
            ->whereBetween('transaction_date', [$startOfMonth->toDateString(), $endOfMonth->toDateString()]);

        if ((clone $query)->count() === 0) {
            return [];
        }

        $income = (float) (clone $query)->where('type', TransactionType::Income->value)->sum('amount');
        $expenses = (float) (clone $query)->where('type', TransactionType::Expense->value)->sum('amount');
        $balance = $income - $expenses;

        return [[
            'key' => 'finance:'.$startOfMonth->format('Y-m'),
            'category' => 'finance',
            'category_label' => 'Finance',
            'title' => 'Finance report for '.$startOfMonth->format('F Y'),
            'body' => 'Income '.$this->rupiah($income)
                .' · Expenses '.$this->rupiah($expenses)
                .' · Balance '.$this->rupiah($balance).'.',
            'severity' => $expenses > $income ? 'warning' : 'info',
            'action_label' => 'Open finance',
            'action_url' => route('transactions.index'),
            'occurred_at' => $startOfMonth->toIso8601String(),
        ]];
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function peopleReports(User $user): array
    {
        $cutoff = now()->subDays(30);

        $people = Person::where('user_id', $user->id)
            ->where(function (Builder $query) use ($cutoff): void {
                $query->where('last_contacted_at', '<', $cutoff->toDateString())
                    ->orWhere(function (Builder $query) use ($cutoff): void {
                        $query->whereNull('last_contacted_at')
                            ->where('created_at', '<', $cutoff);
                    });
            })
            ->orderBy('last_contacted_at')
            ->limit(5)
            ->get();

        return array_values($people->map(function (Person $person): array {
            $lastContacted = $person->last_contacted_at?->toDateString();
            $body = $lastContacted !== null
                ? 'Last contacted '.$person->last_contacted_at->format('M j, Y').'.'
                : 'No contact date has been recorded yet.';
            $receivedAt = $person->last_contacted_at !== null
                ? $person->last_contacted_at->copy()->addDays(30)->toIso8601String()
                : $person->created_at?->copy()->addDays(30)->toIso8601String();

            return [
                'key' => 'person:'.$person->id.':followup:'.($lastContacted ?? 'never'),
                'category' => 'people',
                'category_label' => 'People',
                'title' => 'Follow up with '.$person->name,
                'body' => $body,
                'severity' => 'warning',
                'action_label' => 'View person',
                'action_url' => route('people.show', $person),
                'occurred_at' => $receivedAt,
            ];
        })->all());
    }

    /**
     * @return list<array{
     *     key: string,
     *     category: string,
     *     category_label: string,
     *     title: string,
     *     body: string,
     *     severity: string,
     *     action_label: string,
     *     action_url: string,
     *     occurred_at: string|null
     * }>
     */
    private function opportunityReports(User $user): array
    {
        $now = now();
        $horizon = $now->addDays(7);

        $opportunities = Opportunity::where('user_id', $user->id)
            ->whereNotIn('status', [
                OpportunityStatus::Won->value,
                OpportunityStatus::Rejected->value,
                OpportunityStatus::Expired->value,
            ])
            ->whereNotNull('due_date')
            ->where('due_date', '<=', $horizon)
            ->orderBy('due_date')
            ->limit(5)
            ->get();

        return array_values($opportunities->map(function (Opportunity $opportunity) use ($now): array {
            $isOverdue = $opportunity->due_date !== null && $opportunity->due_date->lt($now);

            return [
                'key' => 'opportunity:'.$opportunity->id.':due:'.($opportunity->due_date?->toDateString() ?? ''),
                'category' => 'opportunities',
                'category_label' => 'Opportunities',
                'title' => ($isOverdue ? 'Opportunity overdue: ' : 'Opportunity due soon: ').$opportunity->title,
                'body' => 'Due '.$opportunity->due_date?->format('M j, Y')
                    .'. Next action: '.($opportunity->next_action ?? 'not set').'.',
                'severity' => $isOverdue ? 'urgent' : 'warning',
                'action_label' => 'View opportunity',
                'action_url' => route('opportunities.show', $opportunity),
                'occurred_at' => $opportunity->due_date?->copy()->subDays(7)->toIso8601String(),
            ];
        })->all());
    }

    private function rupiah(float $amount): string
    {
        $formatted = number_format(abs($amount), 0, ',', '.');

        return $amount < 0 ? '-Rp '.$formatted : 'Rp '.$formatted;
    }
}

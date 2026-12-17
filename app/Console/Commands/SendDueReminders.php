<?php

namespace App\Console\Commands;

use App\Enums\GoalStatus;
use App\Enums\HabitFrequency;
use App\Enums\HabitStatus;
use App\Enums\OpportunityStatus;
use App\Enums\ProjectStatus;
use App\Enums\TodoStatus;
use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\Opportunity;
use App\Models\Project;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\User;
use App\Notifications\DueReminder;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('reminders:send-due')]
#[Description('Send daily due date reminders to users')]
class SendDueReminders extends Command
{
    public function handle(): int
    {
        $startOfToday = now()->startOfDay();
        $endOfToday = now()->endOfDay();
        $endOfSoonWindow = now()->addDays(3)->endOfDay();
        $openTodoStatuses = [TodoStatus::Todo->value, TodoStatus::InProgress->value];
        $closedOpportunityStatuses = [
            OpportunityStatus::Won->value,
            OpportunityStatus::Rejected->value,
            OpportunityStatus::Expired->value,
        ];

        User::query()->chunkById(100, function ($users) use ($startOfToday, $endOfToday, $endOfSoonWindow, $openTodoStatuses, $closedOpportunityStatuses): void {
            foreach ($users as $user) {
                $alreadySent = $user->notifications()
                    ->where('type', DueReminder::class)
                    ->where('created_at', '>=', $startOfToday)
                    ->exists();

                if ($alreadySent) {
                    continue;
                }

                $lines = [];

                $overdueTodos = Todo::where('user_id', $user->id)
                    ->whereIn('status', $openTodoStatuses)
                    ->whereNotNull('due_date')
                    ->where('due_date', '<', $startOfToday)
                    ->count();
                if ($overdueTodos > 0) {
                    $lines[] = $overdueTodos.' overdue todo'.($overdueTodos === 1 ? '' : 's');
                }

                $dueTodayTodos = Todo::where('user_id', $user->id)
                    ->whereIn('status', $openTodoStatuses)
                    ->whereBetween('due_date', [$startOfToday, $endOfToday])
                    ->count();
                if ($dueTodayTodos > 0) {
                    $lines[] = $dueTodayTodos.' todo'.($dueTodayTodos === 1 ? '' : 's').' due today';
                }

                $dueOpportunities = Opportunity::where('user_id', $user->id)
                    ->whereNotIn('status', $closedOpportunityStatuses)
                    ->whereNotNull('due_date')
                    ->where('due_date', '<=', $endOfToday)
                    ->count();
                if ($dueOpportunities > 0) {
                    $lines[] = $dueOpportunities.' opportunit'.($dueOpportunities === 1 ? 'y' : 'ies').' due or overdue';
                }

                $goalsDueSoon = Goal::where('user_id', $user->id)
                    ->where('status', GoalStatus::Active)
                    ->whereNotNull('target_date')
                    ->whereBetween('target_date', [$startOfToday->toDateString(), $endOfSoonWindow->toDateString()])
                    ->count();
                if ($goalsDueSoon > 0) {
                    $lines[] = $goalsDueSoon.' goal'.($goalsDueSoon === 1 ? '' : 's').' with target date within 3 days';
                }

                $projectsDueSoon = Project::where('user_id', $user->id)
                    ->where('status', ProjectStatus::Active)
                    ->whereNotNull('target_date')
                    ->whereBetween('target_date', [$startOfToday->toDateString(), $endOfSoonWindow->toDateString()])
                    ->count();
                if ($projectsDueSoon > 0) {
                    $lines[] = $projectsDueSoon.' project'.($projectsDueSoon === 1 ? '' : 's').' with target date within 3 days';
                }

                $eventsToday = Event::where('user_id', $user->id)
                    ->whereBetween('starts_at', [$startOfToday, $endOfToday])
                    ->count();
                if ($eventsToday > 0) {
                    $lines[] = $eventsToday.' event'.($eventsToday === 1 ? '' : 's').' today';
                }

                $uncheckedHabits = Habit::where('user_id', $user->id)
                    ->where('status', HabitStatus::Active)
                    ->where('frequency', HabitFrequency::Daily)
                    ->whereDate('start_date', '<=', $startOfToday->toDateString())
                    ->whereDoesntHave('checkIns', function ($query) use ($startOfToday): void {
                        $query->where('date', $startOfToday->toDateString());
                    })
                    ->count();
                if ($uncheckedHabits > 0) {
                    $lines[] = $uncheckedHabits.' habit'.($uncheckedHabits === 1 ? '' : 's').' left to check in';
                }

                $schedulesToday = Schedule::where('user_id', $user->id)
                    ->where('starts_at', '<=', $endOfToday)
                    ->get()
                    ->filter(fn (Schedule $schedule): bool => $schedule->occurrencesBetween($startOfToday, $endOfToday) !== [])
                    ->count();
                if ($schedulesToday > 0) {
                    $lines[] = $schedulesToday.' schedule'.($schedulesToday === 1 ? '' : 's').' today';
                }

                if ($lines === []) {
                    continue;
                }

                $user->notify(new DueReminder($lines, $startOfToday->toDateString()));
            }
        });

        return self::SUCCESS;
    }
}

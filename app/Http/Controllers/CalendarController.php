<?php

namespace App\Http\Controllers;

use App\Enums\ScheduleRecurrence;
use App\Models\Event;
use App\Models\Schedule;
use App\Models\Todo;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class CalendarController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $userId = $request->user()->id;
        $monthInput = $request->string('month')->toString();

        $month = Carbon::today()->startOfMonth();

        if (preg_match('/^[1-9]\d{3}-(0[1-9]|1[0-2])$/', $monthInput) === 1) {
            $parsed = Carbon::createFromFormat('!Y-m', $monthInput);

            if ($parsed !== false) {
                $month = $parsed->startOfMonth();
            }
        }

        $gridStart = $month->copy()->startOfMonth()->startOfWeek(Carbon::MONDAY);
        $gridEnd = $month->copy()->endOfMonth()->endOfWeek(Carbon::SUNDAY);
        $queryStart = $gridStart->copy()->subDay();
        $queryEnd = $gridEnd->copy()->addDay();
        $today = Carbon::today()->toDateString();

        $scheduleItems = Schedule::query()
            ->where('user_id', $userId)
            ->where('starts_at', '<=', $queryEnd)
            ->where(function ($query) use ($queryStart): void {
                $query->where('recurrence', '!=', ScheduleRecurrence::None->value)
                    ->orWhere('starts_at', '>=', $queryStart);
            })
            ->orderBy('starts_at')
            ->get()
            ->flatMap(function (Schedule $schedule) use ($queryStart, $queryEnd): array {
                $durationSeconds = $schedule->ends_at !== null
                    ? max(0, (int) round($schedule->starts_at->diffInSeconds($schedule->ends_at)))
                    : null;

                return collect($schedule->occurrencesBetween($queryStart, $queryEnd))
                    ->map(function (CarbonInterface $occurrence) use ($schedule, $durationSeconds): array {
                        $occurrenceEnd = $durationSeconds !== null
                            ? $occurrence->copy()->addSeconds($durationSeconds)
                            : null;

                        return [
                            'type' => 'schedule',
                            'id' => $schedule->id,
                            'title' => $schedule->title,
                            'starts_at' => $occurrence->toIso8601String(),
                            'ends_at' => $occurrenceEnd?->toIso8601String(),
                            'date' => $occurrence->toDateString(),
                            'end_date' => $occurrenceEnd?->toDateString(),
                            'all_day' => $schedule->all_day,
                            'location' => $schedule->location,
                            'meta' => $schedule->recurrence !== ScheduleRecurrence::None
                                ? $schedule->recurrence->label()
                                : null,
                            'status' => null,
                        ];
                    })
                    ->all();
            });

        $eventItems = Event::query()
            ->where('user_id', $userId)
            ->where('starts_at', '<=', $queryEnd)
            ->where(function ($query) use ($queryStart): void {
                $query->where('starts_at', '>=', $queryStart)
                    ->orWhere('ends_at', '>=', $queryStart);
            })
            ->orderBy('starts_at')
            ->get()
            ->map(fn (Event $event): array => [
                'type' => 'event',
                'id' => $event->id,
                'title' => $event->title,
                'starts_at' => $event->starts_at->toIso8601String(),
                'ends_at' => $event->ends_at?->toIso8601String(),
                'date' => $event->starts_at->toDateString(),
                'end_date' => $event->ends_at?->toDateString(),
                'all_day' => $event->all_day,
                'location' => $event->location,
                'meta' => null,
                'status' => null,
            ]);

        $todoItems = Todo::query()
            ->where('user_id', $userId)
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$gridStart, $gridEnd])
            ->orderBy('due_date')
            ->get()
            ->map(fn (Todo $todo): array => [
                'type' => 'todo',
                'id' => $todo->id,
                'title' => $todo->title,
                'starts_at' => $todo->due_date->toIso8601String(),
                'ends_at' => null,
                'date' => $todo->due_date->toDateString(),
                'end_date' => null,
                'all_day' => true,
                'location' => null,
                'meta' => null,
                'status' => $todo->status->value,
            ]);

        $items = $scheduleItems
            ->concat($eventItems)
            ->concat($todoItems)
            ->sortBy('starts_at')
            ->values();

        return Inertia::render('calendar/index', [
            'month' => $month->format('Y-m'),
            'prevMonth' => $month->copy()->subMonth()->format('Y-m'),
            'nextMonth' => $month->copy()->addMonth()->format('Y-m'),
            'gridStart' => $gridStart->toDateString(),
            'gridEnd' => $gridEnd->toDateString(),
            'today' => $today,
            'items' => $items,
        ]);
    }
}

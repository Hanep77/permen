<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Enums\ScheduleRecurrence;
use App\Http\Requests\Schedule\StoreScheduleRequest;
use App\Http\Requests\Schedule\UpdateScheduleRequest;
use App\Models\Schedule;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'recurrence' => request()->string('recurrence')->toString(),
        ];

        $schedulesQuery = Schedule::with('user')->where('user_id', request()->user()->id);
        $this->applySearchFilter($schedulesQuery, $filters['search'], ['title', 'description', 'location']);
        $this->applyExactFilter($schedulesQuery, 'recurrence', $filters['recurrence']);

        $schedules = $schedulesQuery
            ->orderByRaw('CASE WHEN starts_at >= ? THEN 0 ELSE 1 END', [now()])
            ->orderBy('starts_at')
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('schedules/index', [
            'schedules' => $schedules,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('schedules/create');
    }

    public function store(StoreScheduleRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);
        $validated['all_day'] ??= false;
        $validated = $this->normalizeRecurrenceData($validated);

        $schedule = Schedule::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Schedule created successfully.');
        }

        return redirect()->route('schedules.show', $schedule)
            ->with('success', 'Schedule created successfully.');
    }

    public function show(Schedule $schedule): Response
    {
        $this->authorize('view', $schedule);

        $schedule->load([
            'user',
            'exceptions' => fn ($query) => $query->orderBy('date'),
        ]);

        return Inertia::render('schedules/show', [
            'schedule' => $schedule,
            'recurrenceSummary' => $schedule->recurrenceSummary(),
        ]);
    }

    public function edit(Schedule $schedule): Response
    {
        $this->authorize('update', $schedule);

        return Inertia::render('schedules/edit', [
            'schedule' => $schedule,
        ]);
    }

    public function update(UpdateScheduleRequest $request, Schedule $schedule): RedirectResponse
    {
        $this->authorize('update', $schedule);

        $validated = $this->normalizeRecurrenceData($request->validated(), $schedule);

        $schedule->update($validated);

        return redirect()->route('schedules.show', $schedule)
            ->with('success', 'Schedule updated successfully.');
    }

    public function destroy(Schedule $schedule): RedirectResponse
    {
        $this->authorize('delete', $schedule);

        $schedule->deleteWithChildren();

        $this->flashUndo('Schedule deleted.', 'schedules', $schedule->id);

        return redirect()->route('schedules.index');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function normalizeRecurrenceData(array $data, ?Schedule $schedule = null): array
    {
        $recurrence = $data['recurrence']
            ?? $schedule?->recurrence->value
            ?? ScheduleRecurrence::None->value;

        $data['recurrence_interval'] = max(1, (int) ($data['recurrence_interval']
            ?? $schedule?->recurrence_interval
            ?? 1));

        if ($recurrence === ScheduleRecurrence::None->value) {
            $data['recurrence_interval'] = 1;
            $data['recurrence_days'] = null;
            $data['recurrence_month_day'] = null;
            $data['recurrence_ends_at'] = null;

            return $data;
        }

        if ($recurrence === ScheduleRecurrence::Daily->value) {
            $data['recurrence_days'] = null;
            $data['recurrence_month_day'] = null;

            return $data;
        }

        if ($recurrence === ScheduleRecurrence::Weekly->value) {
            $data['recurrence_month_day'] = null;

            if (array_key_exists('recurrence_days', $data)) {
                $days = is_array($data['recurrence_days']) ? $data['recurrence_days'] : [];
                $days = array_values(array_unique(array_map('intval', $days)));
                sort($days);
                $data['recurrence_days'] = $days === [] ? null : $days;
            }

            return $data;
        }

        $data['recurrence_days'] = null;

        return $data;
    }
}

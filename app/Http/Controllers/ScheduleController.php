<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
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

        $schedule->load('user');

        return Inertia::render('schedules/show', [
            'schedule' => $schedule,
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

        $schedule->update($request->validated());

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
}

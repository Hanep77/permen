<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\Habit\StoreHabitRequest;
use App\Http\Requests\Habit\UpdateHabitRequest;
use App\Models\Habit;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class HabitController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'status' => request()->string('status')->toString(),
            'frequency' => request()->string('frequency')->toString(),
        ];

        $today = now()->toDateString();
        $habitsQuery = Habit::with('checkIns')->where('user_id', request()->user()->id);
        $this->applySearchFilter($habitsQuery, $filters['search'], ['title', 'description']);
        $this->applyExactFilter($habitsQuery, 'status', $filters['status']);
        $this->applyExactFilter($habitsQuery, 'frequency', $filters['frequency']);

        $habits = $habitsQuery->latest()->paginate(10)->withQueryString();
        $habits->through(function (Habit $habit) use ($today): Habit {
            $habit->setAttribute('checked_today', $habit->isCheckedInOn($today));
            $habit->setAttribute('current_streak', $habit->currentStreak());
            $habit->setAttribute('longest_streak', $habit->longestStreak());
            $habit->setAttribute('check_ins_this_week', $habit->checkInsThisWeek());
            $habit->setAttribute('is_started', $habit->start_date->toDateString() <= $today);
            $habit->makeHidden(['checkIns', 'user']);

            return $habit;
        });

        return Inertia::render('habits/index', [
            'habits' => $habits,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('habits/create');
    }

    public function store(StoreHabitRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);

        $habit = Habit::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Habit created successfully.');
        }

        return redirect()->route('habits.show', $habit)
            ->with('success', 'Habit created successfully.');
    }

    public function show(Habit $habit): Response
    {
        $this->authorize('view', $habit);

        $today = now()->toDateString();
        $habit->load(['checkIns', 'user']);
        $dates = $habit->checkInDates();
        $habitData = $habit->toArray();
        unset($habitData['check_ins']);

        return Inertia::render('habits/show', [
            'today' => $today,
            'habit' => [
                ...$habitData,
                'checked_today' => $habit->isCheckedInOn($today),
                'is_started' => $habit->start_date->toDateString() <= $today,
                'current_streak' => $habit->currentStreak(),
                'longest_streak' => $habit->longestStreak(),
                'check_ins_this_week' => $habit->checkInsThisWeek(),
                'total_check_ins' => count($dates),
                'check_in_dates' => $dates,
            ],
        ]);
    }

    public function edit(Habit $habit): Response
    {
        $this->authorize('update', $habit);

        return Inertia::render('habits/edit', [
            'habit' => $habit,
        ]);
    }

    public function update(UpdateHabitRequest $request, Habit $habit): RedirectResponse
    {
        $this->authorize('update', $habit);

        $habit->update($request->validated());

        return redirect()->route('habits.show', $habit)
            ->with('success', 'Habit updated successfully.');
    }

    public function destroy(Habit $habit): RedirectResponse
    {
        $this->authorize('delete', $habit);

        $habit->deleteWithChildren();

        $this->flashUndo('Habit deleted.', 'habits', $habit->id);

        return redirect()->route('habits.index');
    }
}

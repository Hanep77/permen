<?php

namespace App\Http\Controllers;

use App\Http\Requests\Schedule\StoreScheduleExceptionRequest;
use App\Models\Schedule;
use App\Models\ScheduleException;
use Illuminate\Http\RedirectResponse;

class ScheduleExceptionController extends Controller
{
    public function store(StoreScheduleExceptionRequest $request, Schedule $schedule): RedirectResponse
    {
        $this->authorize('update', $schedule);

        $schedule->exceptions()->create($request->validated());

        return back()->with('success', 'Schedule exception added.');
    }

    public function destroy(Schedule $schedule, ScheduleException $exception): RedirectResponse
    {
        $this->authorize('update', $schedule);

        abort_unless($exception->schedule_id === $schedule->id, 404);

        $exception->delete();

        return back()->with('success', 'Schedule exception removed.');
    }
}

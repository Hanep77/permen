<?php

namespace App\Http\Controllers;

use App\Http\Requests\Habit\ToggleHabitCheckInRequest;
use App\Models\Habit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class HabitCheckInController extends Controller
{
    public function __invoke(ToggleHabitCheckInRequest $request, Habit $habit): RedirectResponse
    {
        $this->authorize('update', $habit);

        $date = $request->validated('date') ?? now()->toDateString();

        DB::transaction(function () use ($habit, $date): void {
            Habit::whereKey($habit->id)->lockForUpdate()->first();

            $existing = $habit->checkIns()->where('date', $date)->first();

            if ($existing !== null) {
                $existing->delete();

                return;
            }

            $habit->checkIns()->create(['date' => $date]);
        });

        return back();
    }
}

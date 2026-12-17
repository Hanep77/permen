<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\ScheduleRecurrence;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $title
 * @property string|null $description
 * @property string|null $location
 * @property Carbon $starts_at
 * @property Carbon|null $ends_at
 * @property bool $all_day
 * @property ScheduleRecurrence $recurrence
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Database\Factories\ScheduleFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Schedule> whereUserId($value)
 */
#[Fillable(['user_id', 'title', 'description', 'location', 'starts_at', 'ends_at', 'all_day', 'recurrence'])]
class Schedule extends Model
{
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'all_day' => 'boolean',
            'recurrence' => ScheduleRecurrence::class,
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return list<Carbon>
     */
    public function occurrencesBetween(CarbonInterface $rangeStart, CarbonInterface $rangeEnd): array
    {
        $start = Carbon::parse($rangeStart->toDateTimeString());
        $end = Carbon::parse($rangeEnd->toDateTimeString());
        $base = Carbon::parse($this->starts_at->toDateTimeString());

        if ($base->gt($end)) {
            return [];
        }

        if ($this->recurrence === ScheduleRecurrence::None) {
            return $base->gte($start) ? [$base] : [];
        }

        $occurrences = [];

        if ($this->recurrence === ScheduleRecurrence::Weekly || $this->recurrence === ScheduleRecurrence::Monthly) {
            if ($this->recurrence === ScheduleRecurrence::Monthly) {
                return $this->monthlyOccurrences($base, $start, $end);
            }

            $candidate = $base->copy();

            if ($candidate->lt($start)) {
                $weeks = (int) floor(
                    $candidate->copy()->startOfDay()->diffInDays($start->copy()->startOfDay()) / 7
                );

                if ($weeks > 0) {
                    $candidate = $candidate->copy()->addWeeks($weeks);
                }

                while ($candidate->lt($start)) {
                    $candidate = $candidate->copy()->addWeek();
                }
            }

            while ($candidate->lte($end) && count($occurrences) < 500) {
                $occurrences[] = $candidate->copy();
                $candidate = $candidate->copy()->addWeek();
            }

            return $occurrences;
        }

        $candidate = $base->copy();

        if ($candidate->lt($start)) {
            $days = (int) $candidate->copy()->startOfDay()->diffInDays($start->copy()->startOfDay(), false);

            if ($days > 0) {
                $candidate = $candidate->copy()->addDays($days);
            }

            while ($candidate->lt($start)) {
                $candidate = $candidate->copy()->addDay();
            }
        }

        while ($candidate->lte($end) && count($occurrences) < 500) {
            $occurrences[] = $candidate->copy();
            $candidate = $candidate->copy()->addDay();
        }

        return $occurrences;
    }

    /**
     * @return list<Carbon>
     */
    private function monthlyOccurrences(Carbon $base, Carbon $start, Carbon $end): array
    {
        $offset = 0;

        if ($base->lt($start)) {
            $offset = max(0, (int) $base->copy()->startOfMonth()->diffInMonths($start->copy()->startOfMonth(), false));
        }

        $candidate = $base->copy()->addMonthsNoOverflow($offset);

        while ($candidate->lt($start)) {
            $offset++;
            $candidate = $base->copy()->addMonthsNoOverflow($offset);
        }

        $occurrences = [];

        while ($candidate->lte($end) && count($occurrences) < 500) {
            $occurrences[] = $candidate->copy();
            $offset++;
            $candidate = $base->copy()->addMonthsNoOverflow($offset);
        }

        return $occurrences;
    }
}

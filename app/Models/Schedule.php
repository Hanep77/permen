<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\ScheduleRecurrence;
use Carbon\CarbonInterface;
use Database\Factories\ScheduleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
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
 * @property int $recurrence_interval
 * @property list<int>|null $recurrence_days
 * @property int|null $recurrence_month_day
 * @property Carbon|null $recurrence_ends_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Collection<int, ScheduleException> $exceptions
 *
 * @method static \Database\Factories\ScheduleFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Schedule> whereUserId($value)
 */
#[Fillable([
    'user_id',
    'title',
    'description',
    'location',
    'starts_at',
    'ends_at',
    'all_day',
    'recurrence',
    'recurrence_interval',
    'recurrence_days',
    'recurrence_month_day',
    'recurrence_ends_at',
])]
class Schedule extends Model
{
    /** @use HasFactory<ScheduleFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'all_day' => 'boolean',
            'recurrence' => ScheduleRecurrence::class,
            'recurrence_interval' => 'integer',
            'recurrence_days' => 'array',
            'recurrence_month_day' => 'integer',
            'recurrence_ends_at' => 'date',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<ScheduleException, $this>
     */
    public function exceptions(): HasMany
    {
        return $this->hasMany(ScheduleException::class);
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

        $recurrenceEnd = $this->recurrence_ends_at !== null
            ? Carbon::parse($this->recurrence_ends_at->toDateString())->endOfDay()
            : null;

        if ($recurrenceEnd !== null && $base->gt($recurrenceEnd)) {
            return [];
        }

        $hardEnd = $recurrenceEnd !== null && $recurrenceEnd->lt($end)
            ? $recurrenceEnd
            : $end;

        $excludedDates = $this->excludedDates();
        $interval = max(1, (int) ($this->recurrence_interval ?? 1));

        if ($this->recurrence === ScheduleRecurrence::None) {
            if ($base->lt($start) || $base->gt($hardEnd)) {
                return [];
            }

            return isset($excludedDates[$base->toDateString()]) ? [] : [$base];
        }

        $occurrences = match ($this->recurrence) {
            ScheduleRecurrence::Daily => $this->dailyOccurrences($base, $start, $hardEnd, $interval),
            ScheduleRecurrence::Weekly => $this->weeklyOccurrences($base, $start, $hardEnd, $interval),
            default => $this->monthlyOccurrences($base, $start, $hardEnd, $interval),
        };

        return array_values(array_filter(
            $occurrences,
            fn (Carbon $occurrence): bool => ! isset($excludedDates[$occurrence->toDateString()]),
        ));
    }

    public function recurrenceSummary(): string
    {
        $interval = max(1, (int) ($this->recurrence_interval ?? 1));

        if ($this->recurrence === ScheduleRecurrence::None) {
            return 'Does not repeat';
        }

        if ($this->recurrence === ScheduleRecurrence::Daily) {
            return $interval === 1 ? 'Daily' : "Every {$interval} days";
        }

        if ($this->recurrence === ScheduleRecurrence::Weekly) {
            $days = $this->normalizedRecurrenceDays();

            if ($days === []) {
                $days = [$this->starts_at->dayOfWeekIso];
            }

            $labels = array_map(fn (int $day): string => self::weekdayLabel($day), $days);
            $dayList = count($labels) > 1
                ? implode(', ', array_slice($labels, 0, -1)).' & '.end($labels)
                : $labels[0];

            return $interval === 1
                ? "Every week on {$dayList}"
                : "Every {$interval} weeks on {$dayList}";
        }

        $monthDay = $this->recurrence_month_day;
        $dayDescription = $monthDay === -1
            ? 'the last day'
            : 'day '.($monthDay ?? $this->starts_at->day);

        return $interval === 1
            ? "Monthly on {$dayDescription}"
            : "Every {$interval} months on {$dayDescription}";
    }

    /**
     * @return list<int>
     */
    private function normalizedRecurrenceDays(): array
    {
        if (! is_array($this->recurrence_days)) {
            return [];
        }

        $days = array_values(array_unique(array_map('intval', $this->recurrence_days)));
        sort($days);

        return array_values(array_filter(
            $days,
            fn (int $day): bool => $day >= 1 && $day <= 7,
        ));
    }

    /**
     * @return array<string, int>
     */
    private function excludedDates(): array
    {
        $exceptions = $this->relationLoaded('exceptions')
            ? $this->exceptions
            : $this->exceptions()->get();

        $dates = [];

        foreach ($exceptions as $exception) {
            $dates[$exception->date->toDateString()] = 1;
        }

        return $dates;
    }

    /**
     * @return list<Carbon>
     */
    private function dailyOccurrences(Carbon $base, Carbon $start, Carbon $end, int $interval): array
    {
        $candidate = $base->copy();

        if ($candidate->lt($start)) {
            $daysDiff = (int) floor(
                $candidate->copy()->startOfDay()->diffInDays($start->copy()->startOfDay(), false)
            );

            if ($daysDiff > 0) {
                $candidate = $candidate->copy()->addDays((int) ceil($daysDiff / $interval) * $interval);
            }

            while ($candidate->lt($start)) {
                $candidate = $candidate->copy()->addDays($interval);
            }
        }

        $occurrences = [];

        while ($candidate->lte($end) && count($occurrences) < 500) {
            $occurrences[] = $candidate->copy();
            $candidate = $candidate->copy()->addDays($interval);
        }

        return $occurrences;
    }

    /**
     * @return list<Carbon>
     */
    private function weeklyOccurrences(Carbon $base, Carbon $start, Carbon $end, int $interval): array
    {
        $days = $this->normalizedRecurrenceDays();

        if ($days === []) {
            $days = [$base->dayOfWeekIso];
        }

        $baseWeekStart = $base->copy()->startOfWeek(Carbon::MONDAY);
        $targetWeekStart = $start->copy()->startOfWeek(Carbon::MONDAY);
        $weekStart = $baseWeekStart->copy();

        if ($weekStart->lt($targetWeekStart)) {
            $weeksDiff = (int) floor(
                $weekStart->diffInDays($targetWeekStart, false) / 7
            );
            $steps = intdiv(max(0, $weeksDiff), $interval);

            $weekStart = $weekStart->copy()->addWeeks($steps * $interval);

            while ($weekStart->lt($targetWeekStart)) {
                $weekStart = $weekStart->copy()->addWeeks($interval);
            }
        }

        $occurrences = [];

        while ($weekStart->lte($end) && count($occurrences) < 500) {
            foreach ($days as $day) {
                $candidate = $weekStart->copy()
                    ->addDays($day - 1)
                    ->setTime($base->hour, $base->minute, $base->second);

                if ($candidate->lt($base) || $candidate->lt($start) || $candidate->gt($end)) {
                    continue;
                }

                $occurrences[] = $candidate;
            }

            $weekStart = $weekStart->copy()->addWeeks($interval);
        }

        return $occurrences;
    }

    /**
     * @return list<Carbon>
     */
    private function monthlyOccurrences(Carbon $base, Carbon $start, Carbon $end, int $interval): array
    {
        $baseMonthStart = $base->copy()->startOfMonth();
        $targetMonthStart = $start->copy()->startOfMonth();
        $monthStart = $baseMonthStart->copy();

        if ($monthStart->lt($targetMonthStart)) {
            $monthsDiff = (int) floor($monthStart->diffInMonths($targetMonthStart, false));
            $steps = intdiv(max(0, $monthsDiff), $interval);

            $monthStart = $monthStart->copy()->addMonthsNoOverflow($steps * $interval);

            while ($monthStart->lt($targetMonthStart)) {
                $monthStart = $monthStart->copy()->addMonthsNoOverflow($interval);
            }
        }

        $monthDay = $this->recurrence_month_day;
        $occurrences = [];

        while ($monthStart->lte($end) && count($occurrences) < 500) {
            $day = $monthDay === -1
                ? $monthStart->copy()->daysInMonth
                : ($monthDay ?? $base->day);

            if ($day >= 1 && $day <= $monthStart->daysInMonth) {
                $candidate = $monthStart->copy()
                    ->day($day)
                    ->setTime($base->hour, $base->minute, $base->second);

                if (! $candidate->lt($base) && ! $candidate->lt($start) && ! $candidate->gt($end)) {
                    $occurrences[] = $candidate;
                }
            }

            $monthStart = $monthStart->copy()->addMonthsNoOverflow($interval);
        }

        return $occurrences;
    }

    private static function weekdayLabel(int $day): string
    {
        return match ($day) {
            1 => 'Mon',
            2 => 'Tue',
            3 => 'Wed',
            4 => 'Thu',
            5 => 'Fri',
            6 => 'Sat',
            7 => 'Sun',
            default => '',
        };
    }
}

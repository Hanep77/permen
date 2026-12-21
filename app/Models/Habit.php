<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\HabitFrequency;
use App\Enums\HabitStatus;
use Carbon\CarbonInterface;
use Database\Factories\HabitFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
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
 * @property HabitFrequency $frequency
 * @property HabitStatus $status
 * @property Carbon $start_date
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Collection<int, HabitCheckIn> $checkIns
 *
 * @method static \Database\Factories\HabitFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Habit> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Habit> whereStatus($value)
 */
#[Fillable(['user_id', 'title', 'description', 'frequency', 'status', 'start_date'])]
class Habit extends Model
{
    /** @use HasFactory<HabitFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    /**
     * @var list<string>|null
     */
    private ?array $checkInDatesCache = null;

    protected function casts(): array
    {
        return [
            'frequency' => HabitFrequency::class,
            'status' => HabitStatus::class,
            'start_date' => 'date',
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
     * @return HasMany<HabitCheckIn, $this>
     */
    public function checkIns(): HasMany
    {
        return $this->hasMany(HabitCheckIn::class);
    }

    /**
     * @param  Builder<Habit>  $query
     * @return Builder<Habit>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', HabitStatus::Active);
    }

    public function isCheckedInOn(CarbonInterface|string $date): bool
    {
        return in_array($this->normalizeDate($date), $this->checkInDates(), true);
    }

    public function currentStreak(?CarbonInterface $today = null): int
    {
        $dates = array_flip($this->checkInDates());
        $reference = $today !== null
            ? Carbon::parse($today->toDateString())
            : Carbon::today();

        if ($this->frequency === HabitFrequency::Weekly) {
            $weeks = $this->weekKeys($dates);
            $cursor = $reference->copy()->startOfWeek();

            if (! isset($weeks[$cursor->format('o-W')])) {
                $cursor = $cursor->subWeek();
            }

            $streak = 0;

            while (isset($weeks[$cursor->format('o-W')])) {
                $streak++;
                $cursor = $cursor->subWeek();
            }

            return $streak;
        }

        $cursor = $reference->copy()->startOfDay();

        if (! isset($dates[$cursor->toDateString()])) {
            $cursor = $cursor->subDay();
        }

        $streak = 0;

        while (isset($dates[$cursor->toDateString()])) {
            $streak++;
            $cursor = $cursor->subDay();
        }

        return $streak;
    }

    public function longestStreak(): int
    {
        $points = $this->frequency === HabitFrequency::Weekly
            ? $this->weekStarts()
            : $this->checkInDates();

        if ($points === []) {
            return 0;
        }

        sort($points);

        $longest = 0;
        $current = 0;
        $previous = null;

        foreach ($points as $point) {
            $date = Carbon::parse($point)->startOfDay();

            if ($previous !== null) {
                $next = $this->frequency === HabitFrequency::Weekly
                    ? $previous->copy()->addWeek()
                    : $previous->copy()->addDay();

                $current = $next->equalTo($date) ? $current + 1 : 1;
            } else {
                $current = 1;
            }

            $longest = max($longest, $current);
            $previous = $date;
        }

        return $longest;
    }

    public function checkInsThisWeek(?CarbonInterface $today = null): int
    {
        $reference = $today !== null
            ? Carbon::parse($today->toDateString())
            : Carbon::today();
        $weekStart = $reference->copy()->startOfWeek()->toDateString();
        $weekEnd = $reference->copy()->endOfWeek()->toDateString();

        return count(array_filter(
            $this->checkInDates(),
            fn (string $date): bool => $date >= $weekStart && $date <= $weekEnd,
        ));
    }

    /**
     * @return list<string>
     */
    public function checkInDates(): array
    {
        if ($this->checkInDatesCache !== null) {
            return $this->checkInDatesCache;
        }

        $checkIns = $this->relationLoaded('checkIns')
            ? $this->checkIns
            : $this->checkIns()->get();

        return $this->checkInDatesCache = array_values(
            $checkIns
                ->map(fn (HabitCheckIn $checkIn): string => $checkIn->date->toDateString())
                ->unique()
                ->sort()
                ->all(),
        );
    }

    /**
     * @param  array<string, int>  $dates
     * @return array<string, int>
     */
    private function weekKeys(array $dates): array
    {
        $weeks = [];

        foreach (array_keys($dates) as $date) {
            $weeks[Carbon::parse($date)->format('o-W')] = 1;
        }

        return $weeks;
    }

    /**
     * @return list<string>
     */
    private function weekStarts(): array
    {
        return array_values(
            collect($this->checkInDates())
                ->map(fn (string $date): string => Carbon::parse($date)->startOfWeek()->toDateString())
                ->unique()
                ->all(),
        );
    }

    private function normalizeDate(CarbonInterface|string $date): string
    {
        return is_string($date)
            ? Carbon::parse($date)->toDateString()
            : $date->format('Y-m-d');
    }
}

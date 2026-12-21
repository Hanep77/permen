<?php

namespace App\Models;

use Database\Factories\HabitCheckInFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $habit_id
 * @property Carbon $date
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Habit $habit
 *
 * @method static \Database\Factories\HabitCheckInFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\HabitCheckIn> whereHabitId($value)
 */
#[Fillable(['habit_id', 'date'])]
class HabitCheckIn extends Model
{
    /** @use HasFactory<HabitCheckInFactory> */
    use HasFactory;

    /**
     * @return Attribute<Carbon, Carbon|string>
     */
    protected function date(): Attribute
    {
        return Attribute::make(
            get: fn (string $value): Carbon => Carbon::parse($value),
            set: fn (Carbon|string $value): string => (is_string($value) ? Carbon::parse($value) : $value)->toDateString(),
        );
    }

    /**
     * @return BelongsTo<Habit, $this>
     */
    public function habit(): BelongsTo
    {
        return $this->belongsTo(Habit::class);
    }
}

<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use Carbon\CarbonInterface;
use Database\Factories\EventFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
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
 * @property string|null $url
 * @property Carbon $starts_at
 * @property Carbon|null $ends_at
 * @property bool $all_day
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 *
 * @method static \Database\Factories\EventFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Event> whereUserId($value)
 */
#[Fillable(['user_id', 'title', 'description', 'location', 'url', 'starts_at', 'ends_at', 'all_day'])]
class Event extends Model
{
    /** @use HasFactory<EventFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'all_day' => 'boolean',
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
     * @param  Builder<Event>  $query
     * @return Builder<Event>
     */
    public function scopeUpcoming(Builder $query): Builder
    {
        $now = now();

        return $query->where(function ($query) use ($now): void {
            $query->where('starts_at', '>=', $now)
                ->orWhere('ends_at', '>=', $now)
                ->orWhere(function ($query) use ($now): void {
                    $query->where('all_day', true)
                        ->whereNull('ends_at')
                        ->whereDate('starts_at', '>=', $now->toDateString());
                });
        });
    }

    /**
     * @param  Builder<Event>  $query
     * @return Builder<Event>
     */
    public function scopePast(Builder $query): Builder
    {
        $now = now();

        return $query->where(function ($query) use ($now): void {
            $query->where('ends_at', '<', $now)
                ->orWhere(function ($query) use ($now): void {
                    $query->whereNull('ends_at')
                        ->where('all_day', false)
                        ->where('starts_at', '<', $now);
                })
                ->orWhere(function ($query) use ($now): void {
                    $query->whereNull('ends_at')
                        ->where('all_day', true)
                        ->whereDate('starts_at', '<', $now->toDateString());
                });
        });
    }
}

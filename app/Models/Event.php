<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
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
 * @property string|null $url
 * @property Carbon $starts_at
 * @property Carbon|null $ends_at
 * @property bool $all_day
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Database\Factories\EventFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Event> whereUserId($value)
 */
#[Fillable(['user_id', 'title', 'description', 'location', 'url', 'starts_at', 'ends_at', 'all_day'])]
class Event extends Model
{
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'all_day' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeUpcoming($query)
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

    public function scopePast($query)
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

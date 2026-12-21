<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\JournalMood;
use Carbon\CarbonInterface;
use Database\Factories\JournalEntryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property Carbon $entry_date
 * @property string $title
 * @property string $content
 * @property JournalMood|null $mood
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 *
 * @method static \Database\Factories\JournalEntryFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\JournalEntry> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\JournalEntry> whereMood($value)
 */
#[Fillable(['user_id', 'entry_date', 'title', 'content', 'mood'])]
class JournalEntry extends Model
{
    /** @use HasFactory<JournalEntryFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'entry_date' => 'date',
            'mood' => JournalMood::class,
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

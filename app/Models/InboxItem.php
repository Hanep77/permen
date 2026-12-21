<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\InboxItemStatus;
use Carbon\CarbonInterface;
use Database\Factories\InboxItemFactory;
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
 * @property string|null $content
 * @property InboxItemStatus $status
 * @property Carbon|null $processed_at
 * @property string|null $converted_to
 * @property int|null $converted_id
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Database\Factories\InboxItemFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\InboxItem> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\InboxItem> whereStatus($value)
 */
#[Fillable(['user_id', 'title', 'content', 'status', 'processed_at', 'converted_to', 'converted_id'])]
class InboxItem extends Model
{
    /** @use HasFactory<InboxItemFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'status' => InboxItemStatus::class,
            'processed_at' => 'datetime',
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

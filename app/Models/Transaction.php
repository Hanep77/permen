<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\TransactionType;
use Carbon\CarbonInterface;
use Database\Factories\TransactionFactory;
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
 * @property TransactionType $type
 * @property string $amount
 * @property string|null $category
 * @property Carbon $transaction_date
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 *
 * @method static \Database\Factories\TransactionFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Transaction> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Transaction> whereType($value)
 */
#[Fillable(['user_id', 'title', 'type', 'amount', 'category', 'transaction_date', 'notes'])]
class Transaction extends Model
{
    /** @use HasFactory<TransactionFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'type' => TransactionType::class,
            'amount' => 'decimal:2',
            'transaction_date' => 'date',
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

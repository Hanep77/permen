<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use Carbon\CarbonInterface;
use Database\Factories\QuestionBankFactory;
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
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Collection<int, Question> $questions
 *
 * @method static \Database\Factories\QuestionBankFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\QuestionBank> whereUserId($value)
 */
#[Fillable(['user_id', 'title', 'description'])]
class QuestionBank extends Model
{
    /** @use HasFactory<QuestionBankFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<Question, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class);
    }

    /**
     * @return list<string>
     */
    protected function cascadeDeleteRelations(): array
    {
        return ['questions'];
    }
}

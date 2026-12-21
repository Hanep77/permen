<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\QuestionDifficulty;
use Carbon\CarbonInterface;
use Database\Factories\QuestionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $question_bank_id
 * @property string $question
 * @property string $answer
 * @property string|null $explanation
 * @property QuestionDifficulty $difficulty
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read QuestionBank $questionBank
 *
 * @method static \Database\Factories\QuestionFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Question> whereQuestionBankId($value)
 */
#[Fillable(['question_bank_id', 'question', 'answer', 'explanation', 'difficulty'])]
class Question extends Model
{
    /** @use HasFactory<QuestionFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'difficulty' => QuestionDifficulty::class,
        ];
    }

    /**
     * @return BelongsTo<QuestionBank, $this>
     */
    public function questionBank(): BelongsTo
    {
        return $this->belongsTo(QuestionBank::class);
    }
}

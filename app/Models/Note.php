<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use Carbon\CarbonInterface;
use Database\Factories\NoteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $project_id
 * @property int|null $goal_id
 * @property int|null $learning_item_id
 * @property string $title
 * @property string $content
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Project|null $project
 * @property-read Goal|null $goal
 * @property-read LearningItem|null $learningItem
 *
 * @method static \Database\Factories\NoteFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Note> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Note> whereProjectId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Note> whereGoalId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Note> whereLearningItemId($value)
 */
#[Fillable(['user_id', 'project_id', 'goal_id', 'learning_item_id', 'title', 'content'])]
class Note extends Model
{
    /** @use HasFactory<NoteFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<Goal, $this>
     */
    public function goal(): BelongsTo
    {
        return $this->belongsTo(Goal::class);
    }

    /**
     * @return BelongsTo<LearningItem, $this>
     */
    public function learningItem(): BelongsTo
    {
        return $this->belongsTo(LearningItem::class);
    }
}

<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\Priority;
use App\Enums\TodoStatus;
use Carbon\CarbonInterface;
use Database\Factories\TodoFactory;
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
 * @property int|null $project_id
 * @property int|null $goal_id
 * @property int|null $learning_item_id
 * @property string $title
 * @property string|null $description
 * @property TodoStatus $status
 * @property Priority $priority
 * @property Carbon|null $due_date
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Project|null $project
 * @property-read Goal|null $goal
 * @property-read LearningItem|null $learningItem
 *
 * @method static \Database\Factories\TodoFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Todo> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Todo> whereProjectId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Todo> whereGoalId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Todo> whereStatus($value)
 */
#[Fillable(['user_id', 'project_id', 'goal_id', 'learning_item_id', 'title', 'description', 'status', 'priority', 'due_date', 'completed_at'])]
class Todo extends Model
{
    /** @use HasFactory<TodoFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'due_date' => 'datetime',
            'completed_at' => 'datetime',
            'status' => TodoStatus::class,
            'priority' => Priority::class,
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

    /**
     * @param  Builder<Todo>  $query
     * @return Builder<Todo>
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', TodoStatus::Todo);
    }

    /**
     * @param  Builder<Todo>  $query
     * @return Builder<Todo>
     */
    public function scopeInProgress(Builder $query): Builder
    {
        return $query->where('status', TodoStatus::InProgress);
    }

    /**
     * @param  Builder<Todo>  $query
     * @return Builder<Todo>
     */
    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', TodoStatus::Completed);
    }

    /**
     * @param  Builder<Todo>  $query
     * @return Builder<Todo>
     */
    public function scopeOverdue(Builder $query): Builder
    {
        return $query->where('due_date', '<', now())
            ->where('status', '!=', TodoStatus::Completed);
    }

    /**
     * @param  Builder<Todo>  $query
     * @return Builder<Todo>
     */
    public function scopeHighPriority(Builder $query): Builder
    {
        return $query->where('priority', Priority::High);
    }
}

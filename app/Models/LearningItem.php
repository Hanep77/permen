<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\LearningItemType;
use Carbon\CarbonInterface;
use Database\Factories\LearningItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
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
 * @property int|null $goal_id
 * @property string $title
 * @property string $description
 * @property LearningItemType $type
 * @property Carbon|null $start_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Goal|null $goal
 * @property-read Collection<int, Note> $notes
 * @property-read Collection<int, Todo> $todos
 * @property-read Collection<int, \App\Models\Resource> $resources
 *
 * @method static \Database\Factories\LearningItemFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\LearningItem> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\LearningItem> whereGoalId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\LearningItem> whereType($value)
 */
#[Fillable(['user_id', 'goal_id', 'title', 'description', 'type', 'start_at', 'completed_at'])]
class LearningItem extends Model
{
    /** @use HasFactory<LearningItemFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'completed_at' => 'datetime',
            'type' => LearningItemType::class,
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
     * @return BelongsTo<Goal, $this>
     */
    public function goal(): BelongsTo
    {
        return $this->belongsTo(Goal::class);
    }

    /**
     * @return HasMany<Note, $this>
     */
    public function notes(): HasMany
    {
        return $this->hasMany(Note::class);
    }

    /**
     * @return HasMany<Todo, $this>
     */
    public function todos(): HasMany
    {
        return $this->hasMany(Todo::class);
    }

    /**
     * @return HasMany<\App\Models\Resource, $this>
     */
    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }

    /**
     * @return list<string>
     */
    protected function cascadeDeleteRelations(): array
    {
        return ['notes', 'resources', 'todos'];
    }

    /**
     * @param  Builder<LearningItem>  $query
     * @return Builder<LearningItem>
     */
    public function scopeCompleted(Builder $query): Builder
    {
        return $query->whereNotNull('completed_at');
    }

    /**
     * @param  Builder<LearningItem>  $query
     * @return Builder<LearningItem>
     */
    public function scopeInProgress(Builder $query): Builder
    {
        return $query->whereNull('completed_at');
    }
}

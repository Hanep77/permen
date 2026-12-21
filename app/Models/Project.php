<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\ProjectStatus;
use Carbon\CarbonInterface;
use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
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
 * @property ProjectStatus $status
 * @property Carbon|null $start_date
 * @property Carbon|null $target_date
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Goal|null $goal
 * @property-read Collection<int, Note> $notes
 * @property-read Collection<int, \App\Models\Resource> $resources
 * @property-read Collection<int, Todo> $todos
 * @property-read int $todos_count
 * @property-read int $completed_todos_count
 *
 * @method static \Database\Factories\ProjectFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Project> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Project> whereGoalId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Project> whereStatus($value)
 */
#[Fillable(['user_id', 'goal_id', 'title', 'description', 'status', 'start_date', 'target_date', 'completed_at'])]
class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'target_date' => 'date',
            'completed_at' => 'datetime',
            'status' => ProjectStatus::class,
        ];
    }

    /**
     * @return Attribute<bool, never>
     */
    protected function isActive(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->status === ProjectStatus::Active,
        );
    }

    /**
     * @return Attribute<bool, never>
     */
    protected function isCompleted(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->status === ProjectStatus::Completed,
        );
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
     * @return HasMany<\App\Models\Resource, $this>
     */
    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }

    /**
     * @return HasMany<Todo, $this>
     */
    public function todos(): HasMany
    {
        return $this->hasMany(Todo::class);
    }

    /**
     * @return list<string>
     */
    protected function cascadeDeleteRelations(): array
    {
        return ['notes', 'resources', 'todos'];
    }

    /**
     * @param  Builder<Project>  $query
     * @return Builder<Project>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', ProjectStatus::Active);
    }

    /**
     * @param  Builder<Project>  $query
     * @return Builder<Project>
     */
    public function scopeDraft(Builder $query): Builder
    {
        return $query->where('status', ProjectStatus::Draft);
    }

    /**
     * @param  Builder<Project>  $query
     * @return Builder<Project>
     */
    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', ProjectStatus::Completed);
    }
}

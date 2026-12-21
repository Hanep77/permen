<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\GoalStatus;
use Carbon\CarbonInterface;
use Database\Factories\GoalFactory;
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
 * @property string $title
 * @property string $description
 * @property GoalStatus $status
 * @property Carbon|null $start_date
 * @property Carbon|null $target_date
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Collection<int, Project> $projects
 * @property-read Collection<int, Opportunity> $opportunities
 * @property-read Collection<int, Note> $notes
 * @property-read Collection<int, \App\Models\Resource> $resources
 * @property-read Collection<int, Todo> $todos
 * @property-read Collection<int, LearningItem> $learningItems
 * @property-read int $projects_count
 * @property-read int $todos_count
 * @property-read int $completed_todos_count
 *
 * @method static \Database\Factories\GoalFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Goal> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Goal> whereStatus($value)
 */
#[Fillable(['user_id', 'title', 'description', 'status', 'start_date', 'target_date', 'completed_at'])]
class Goal extends Model
{
    /** @use HasFactory<GoalFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'target_date' => 'date',
            'completed_at' => 'datetime',
            'status' => GoalStatus::class,
        ];
    }

    /**
     * @return Attribute<bool, never>
     */
    protected function isActive(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->status === GoalStatus::Active,
        );
    }

    /**
     * @return Attribute<bool, never>
     */
    protected function isCompleted(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->status === GoalStatus::Completed,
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
     * @return HasMany<Project, $this>
     */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    /**
     * @return HasMany<Opportunity, $this>
     */
    public function opportunities(): HasMany
    {
        return $this->hasMany(Opportunity::class);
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
     * @return HasMany<LearningItem, $this>
     */
    public function learningItems(): HasMany
    {
        return $this->hasMany(LearningItem::class);
    }

    /**
     * @return list<string>
     */
    protected function cascadeDeleteRelations(): array
    {
        return ['projects', 'opportunities', 'notes', 'resources', 'todos', 'learningItems'];
    }

    /**
     * @param  Builder<Goal>  $query
     * @return Builder<Goal>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', GoalStatus::Active);
    }

    /**
     * @param  Builder<Goal>  $query
     * @return Builder<Goal>
     */
    public function scopeDraft(Builder $query): Builder
    {
        return $query->where('status', GoalStatus::Draft);
    }

    /**
     * @param  Builder<Goal>  $query
     * @return Builder<Goal>
     */
    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', GoalStatus::Completed);
    }
}

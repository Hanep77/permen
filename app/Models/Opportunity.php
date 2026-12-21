<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\EstimatedValue;
use App\Enums\OpportunityStatus;
use App\Enums\Priority;
use Carbon\CarbonInterface;
use Database\Factories\OpportunityFactory;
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
 * @property int|null $goal_id
 * @property int|null $project_id
 * @property string $title
 * @property string $description
 * @property OpportunityStatus $status
 * @property string $source
 * @property Priority $priority
 * @property EstimatedValue $estimated_value
 * @property string $next_action
 * @property Carbon|null $due_date
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Goal|null $goal
 * @property-read Project|null $project
 *
 * @method static \Database\Factories\OpportunityFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Opportunity> whereUserId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Opportunity> whereGoalId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Opportunity> whereStatus($value)
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Opportunity> wherePriority($value)
 */
#[Fillable(['user_id', 'goal_id', 'project_id', 'title', 'description', 'status', 'source', 'priority', 'estimated_value', 'next_action', 'due_date'])]
class Opportunity extends Model
{
    /** @use HasFactory<OpportunityFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'due_date' => 'datetime',
            'status' => OpportunityStatus::class,
            'priority' => Priority::class,
            'estimated_value' => EstimatedValue::class,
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
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @param  Builder<Opportunity>  $query
     * @return Builder<Opportunity>
     */
    public function scopeNew(Builder $query): Builder
    {
        return $query->where('status', OpportunityStatus::New);
    }

    /**
     * @param  Builder<Opportunity>  $query
     * @return Builder<Opportunity>
     */
    public function scopeConsidering(Builder $query): Builder
    {
        return $query->where('status', OpportunityStatus::Considering);
    }

    /**
     * @param  Builder<Opportunity>  $query
     * @return Builder<Opportunity>
     */
    public function scopePursuing(Builder $query): Builder
    {
        return $query->where('status', OpportunityStatus::Pursuing);
    }

    /**
     * @param  Builder<Opportunity>  $query
     * @return Builder<Opportunity>
     */
    public function scopeWon(Builder $query): Builder
    {
        return $query->where('status', OpportunityStatus::Won);
    }

    /**
     * @param  Builder<Opportunity>  $query
     * @return Builder<Opportunity>
     */
    public function scopeHighPriority(Builder $query): Builder
    {
        return $query->where('priority', Priority::High);
    }

    /**
     * @param  Builder<Opportunity>  $query
     * @return Builder<Opportunity>
     */
    public function scopeOverdue(Builder $query): Builder
    {
        return $query->where('due_date', '<', now())->whereNotIn('status', [
            OpportunityStatus::Won,
            OpportunityStatus::Rejected,
            OpportunityStatus::Expired,
        ]);
    }
}

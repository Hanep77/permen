<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use App\Enums\LearningItemType;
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
 * @property int|null $goal_id
 * @property string $title
 * @property string $description
 * @property LearningItemType $type
 * @property Carbon|null $start_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Goal|null $goal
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
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'completed_at' => 'datetime',
            'type' => LearningItemType::class,
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function goal(): BelongsTo
    {
        return $this->belongsTo(Goal::class);
    }

    public function todos(): HasMany
    {
        return $this->hasMany(Todo::class);
    }

    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }

    protected function cascadeDeleteRelations(): array
    {
        return ['resources', 'todos'];
    }

    public function scopeCompleted($query)
    {
        return $query->whereNotNull('completed_at');
    }

    public function scopeInProgress($query)
    {
        return $query->whereNull('completed_at');
    }
}

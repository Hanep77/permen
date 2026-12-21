<?php

namespace App\Models;

use App\Concerns\CascadesSoftDeletes;
use Carbon\CarbonInterface;
use Database\Factories\PersonFactory;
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
 * @property string $name
 * @property string|null $relationship
 * @property string|null $email
 * @property string|null $phone
 * @property Carbon|null $birthday
 * @property Carbon|null $last_contacted_at
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property string|null $deleted_batch
 * @property-read User $user
 * @property-read Collection<int, PersonContact> $contacts
 *
 * @method static \Database\Factories\PersonFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<\App\Models\Person> whereUserId($value)
 */
#[Fillable(['user_id', 'name', 'relationship', 'email', 'phone', 'birthday', 'last_contacted_at', 'notes'])]
class Person extends Model
{
    /** @use HasFactory<PersonFactory> */
    use CascadesSoftDeletes, HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'birthday' => 'date',
            'last_contacted_at' => 'date',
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
     * @return HasMany<PersonContact, $this>
     */
    public function contacts(): HasMany
    {
        return $this->hasMany(PersonContact::class);
    }
}

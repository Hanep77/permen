<?php

namespace App\Policies;

use App\Models\JournalEntry;
use App\Models\User;

class JournalEntryPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, JournalEntry $journal): bool
    {
        return $user->id === $journal->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, JournalEntry $journal): bool
    {
        return $user->id === $journal->user_id;
    }

    public function delete(User $user, JournalEntry $journal): bool
    {
        return $user->id === $journal->user_id;
    }
}

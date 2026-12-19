<?php

namespace App\Policies;

use App\Models\Question;
use App\Models\User;

class QuestionPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Question $question): bool
    {
        return $user->id === $question->questionBank->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Question $question): bool
    {
        return $user->id === $question->questionBank->user_id;
    }

    public function delete(User $user, Question $question): bool
    {
        return $user->id === $question->questionBank->user_id;
    }
}

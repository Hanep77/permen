<?php

namespace App\Http\Controllers;

use App\Http\Requests\Question\StoreQuestionRequest;
use App\Http\Requests\Question\UpdateQuestionRequest;
use App\Models\Question;
use App\Models\QuestionBank;
use Illuminate\Http\RedirectResponse;

class QuestionController extends Controller
{
    public function store(StoreQuestionRequest $request, QuestionBank $questionBank): RedirectResponse
    {
        $this->authorize('update', $questionBank);

        $questionBank->questions()->create($request->validated());

        return redirect()->route('question-banks.show', $questionBank)
            ->with('success', 'Question added successfully.');
    }

    public function update(UpdateQuestionRequest $request, QuestionBank $questionBank, Question $question): RedirectResponse
    {
        $this->authorize('update', $question);

        abort_unless($question->question_bank_id === $questionBank->id, 404);

        $question->update($request->validated());

        return redirect()->route('question-banks.show', $questionBank)
            ->with('success', 'Question updated successfully.');
    }

    public function destroy(QuestionBank $questionBank, Question $question): RedirectResponse
    {
        $this->authorize('delete', $question);

        abort_unless($question->question_bank_id === $questionBank->id, 404);

        $question->deleteWithChildren();

        $this->flashUndo('Question deleted.', 'questions', $question->id);

        return redirect()->route('question-banks.show', $questionBank);
    }
}

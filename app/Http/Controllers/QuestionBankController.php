<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\QuestionBank\StoreQuestionBankRequest;
use App\Http\Requests\QuestionBank\UpdateQuestionBankRequest;
use App\Models\QuestionBank;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class QuestionBankController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
        ];

        $questionBanksQuery = QuestionBank::with('user')
            ->withCount('questions')
            ->where('user_id', request()->user()->id);
        $this->applySearchFilter($questionBanksQuery, $filters['search'], ['title', 'description']);

        $questionBanks = $questionBanksQuery->latest()->paginate(10)->withQueryString();

        return Inertia::render('question-banks/index', [
            'questionBanks' => $questionBanks,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('question-banks/create');
    }

    public function store(StoreQuestionBankRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);

        $questionBank = QuestionBank::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Question bank created successfully.');
        }

        return redirect()->route('question-banks.show', $questionBank)
            ->with('success', 'Question bank created successfully.');
    }

    public function show(QuestionBank $questionBank): Response
    {
        $this->authorize('view', $questionBank);

        $questionBank->load('user')->loadCount('questions');

        return Inertia::render('question-banks/show', [
            'questionBank' => $questionBank,
            'questions' => $questionBank->questions()->orderBy('id')->get(),
        ]);
    }

    public function edit(QuestionBank $questionBank): Response
    {
        $this->authorize('update', $questionBank);

        return Inertia::render('question-banks/edit', [
            'questionBank' => $questionBank,
        ]);
    }

    public function update(UpdateQuestionBankRequest $request, QuestionBank $questionBank): RedirectResponse
    {
        $this->authorize('update', $questionBank);

        $questionBank->update($request->validated());

        return redirect()->route('question-banks.show', $questionBank)
            ->with('success', 'Question bank updated successfully.');
    }

    public function destroy(QuestionBank $questionBank): RedirectResponse
    {
        $this->authorize('delete', $questionBank);

        $questionBank->deleteWithChildren();

        $this->flashUndo('Question bank deleted.', 'question-banks', $questionBank->id);

        return redirect()->route('question-banks.index');
    }
}

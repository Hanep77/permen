<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\JournalEntry\StoreJournalEntryRequest;
use App\Http\Requests\JournalEntry\UpdateJournalEntryRequest;
use App\Models\JournalEntry;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class JournalEntryController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'mood' => request()->string('mood')->toString(),
        ];

        $entriesQuery = JournalEntry::with('user')->where('user_id', request()->user()->id);
        $this->applySearchFilter($entriesQuery, $filters['search'], ['title', 'content']);
        $this->applyExactFilter($entriesQuery, 'mood', $filters['mood']);

        $entries = $entriesQuery
            ->orderByDesc('entry_date')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('journal/index', [
            'entries' => $entries,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('journal/create');
    }

    public function store(StoreJournalEntryRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);

        $entry = JournalEntry::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Journal entry created successfully.');
        }

        return redirect()->route('journal.show', $entry)
            ->with('success', 'Journal entry created successfully.');
    }

    public function show(JournalEntry $journal): Response
    {
        $this->authorize('view', $journal);

        $journal->load('user');

        return Inertia::render('journal/show', [
            'entry' => $journal,
        ]);
    }

    public function edit(JournalEntry $journal): Response
    {
        $this->authorize('update', $journal);

        return Inertia::render('journal/edit', [
            'entry' => $journal,
        ]);
    }

    public function update(UpdateJournalEntryRequest $request, JournalEntry $journal): RedirectResponse
    {
        $this->authorize('update', $journal);

        $journal->update($request->validated());

        return redirect()->route('journal.show', $journal)
            ->with('success', 'Journal entry updated successfully.');
    }

    public function destroy(JournalEntry $journal): RedirectResponse
    {
        $this->authorize('delete', $journal);

        $journal->deleteWithChildren();

        $this->flashUndo('Journal entry deleted.', 'journal', $journal->id);

        return redirect()->route('journal.index');
    }
}

<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\Person\StorePersonRequest;
use App\Http\Requests\Person\UpdatePersonRequest;
use App\Models\Person;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PersonController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'relationship' => request()->string('relationship')->toString(),
        ];

        $userId = request()->user()->id;
        $peopleQuery = Person::with('user')->where('user_id', $userId);

        if ($filters['search'] !== '') {
            $term = '%'.$filters['search'].'%';

            $peopleQuery->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('relationship', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('phone', 'like', $term)
                    ->orWhere('notes', 'like', $term)
                    ->orWhereHas('contacts', function (Builder $contacts) use ($term): void {
                        $contacts->where('label', 'like', $term)
                            ->orWhere('value', 'like', $term);
                    });
            });
        }

        $this->applyExactFilter($peopleQuery, 'relationship', $filters['relationship']);

        $people = $peopleQuery->orderBy('name')->paginate(10)->withQueryString();

        $relationships = Person::query()
            ->where('user_id', $userId)
            ->whereNotNull('relationship')
            ->where('relationship', '!=', '')
            ->distinct()
            ->orderBy('relationship')
            ->pluck('relationship')
            ->values()
            ->all();

        return Inertia::render('people/index', [
            'people' => $people,
            'filters' => $filters,
            'relationships' => $relationships,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('people/create');
    }

    public function store(StorePersonRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        $contacts = $validated['contacts'] ?? [];
        unset($validated['redirect'], $validated['contacts']);

        $person = DB::transaction(function () use ($request, $validated, $contacts): Person {
            $person = Person::create([
                ...$validated,
                'user_id' => $request->user()->id,
            ]);
            $person->contacts()->createMany($contacts);

            return $person;
        });

        if ($redirectMode === 'back') {
            return back()->with('success', 'Person created successfully.');
        }

        return redirect()->route('people.show', $person)
            ->with('success', 'Person created successfully.');
    }

    public function show(Person $person): Response
    {
        $this->authorize('view', $person);

        $person->load(['user', 'contacts']);

        return Inertia::render('people/show', [
            'person' => $person,
        ]);
    }

    public function edit(Person $person): Response
    {
        $this->authorize('update', $person);

        $person->load('contacts');

        return Inertia::render('people/edit', [
            'person' => $person,
        ]);
    }

    public function update(UpdatePersonRequest $request, Person $person): RedirectResponse
    {
        $this->authorize('update', $person);

        $validated = $request->validated();
        $contacts = $validated['contacts'] ?? null;
        unset($validated['contacts']);

        DB::transaction(function () use ($person, $validated, $contacts): void {
            $person->update($validated);

            if ($contacts !== null) {
                $person->contacts()->delete();
                $person->contacts()->createMany($contacts);
            }
        });

        return redirect()->route('people.show', $person)
            ->with('success', 'Person updated successfully.');
    }

    public function destroy(Person $person): RedirectResponse
    {
        $this->authorize('delete', $person);

        $person->deleteWithChildren();

        $this->flashUndo('Person deleted.', 'people', $person->id);

        return redirect()->route('people.index');
    }
}

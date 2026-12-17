<?php

namespace App\Http\Controllers;

use App\Concerns\AppliesIndexFilters;
use App\Http\Requests\Event\StoreEventRequest;
use App\Http\Requests\Event\UpdateEventRequest;
use App\Models\Event;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    use AppliesIndexFilters;

    public function index(): Response
    {
        $filters = [
            'search' => request()->string('search')->trim()->toString(),
            'when' => request()->string('when')->toString(),
        ];

        $eventsQuery = Event::with('user')->where('user_id', request()->user()->id);
        $this->applySearchFilter($eventsQuery, $filters['search'], ['title', 'description', 'location', 'url']);

        if ($filters['when'] === 'upcoming') {
            $eventsQuery->upcoming();
        } elseif ($filters['when'] === 'past') {
            $eventsQuery->past();
        }

        $events = $eventsQuery
            ->orderByRaw('CASE WHEN starts_at >= ? THEN 0 ELSE 1 END', [now()])
            ->orderBy('starts_at')
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString();

        $events->through(function (Event $event): Event {
            if ($event->ends_at !== null) {
                $isPast = $event->ends_at->lt(now());
            } elseif ($event->all_day) {
                $isPast = $event->starts_at->toDateString() < now()->toDateString();
            } else {
                $isPast = $event->starts_at->lt(now());
            }

            $event->setAttribute('is_past', $isPast);

            return $event;
        });

        return Inertia::render('events/index', [
            'events' => $events,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('events/create');
    }

    public function store(StoreEventRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);
        $validated['all_day'] ??= false;

        $event = Event::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Event created successfully.');
        }

        return redirect()->route('events.show', $event)
            ->with('success', 'Event created successfully.');
    }

    public function show(Event $event): Response
    {
        $this->authorize('view', $event);

        $event->load('user');

        return Inertia::render('events/show', [
            'event' => $event,
        ]);
    }

    public function edit(Event $event): Response
    {
        $this->authorize('update', $event);

        return Inertia::render('events/edit', [
            'event' => $event,
        ]);
    }

    public function update(UpdateEventRequest $request, Event $event): RedirectResponse
    {
        $this->authorize('update', $event);

        $event->update($request->validated());

        return redirect()->route('events.show', $event)
            ->with('success', 'Event updated successfully.');
    }

    public function destroy(Event $event): RedirectResponse
    {
        $this->authorize('delete', $event);

        $event->deleteWithChildren();

        $this->flashUndo('Event deleted.', 'events', $event->id);

        return redirect()->route('events.index');
    }
}

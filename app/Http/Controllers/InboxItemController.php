<?php

namespace App\Http\Controllers;

use App\Enums\InboxItemStatus;
use App\Enums\Priority;
use App\Enums\TodoStatus;
use App\Http\Requests\Inbox\ConvertInboxItemRequest;
use App\Http\Requests\Inbox\StoreInboxItemRequest;
use App\Http\Requests\Inbox\UpdateInboxItemRequest;
use App\Models\InboxItem;
use App\Models\Note;
use App\Models\Todo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class InboxItemController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('inbox/items/create');
    }

    public function store(StoreInboxItemRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $redirectMode = $validated['redirect'] ?? null;
        unset($validated['redirect']);

        $inboxItem = InboxItem::create([
            ...$validated,
            'user_id' => $request->user()->id,
            'status' => InboxItemStatus::Unread,
        ]);

        if ($redirectMode === 'back') {
            return back()->with('success', 'Inbox item captured.');
        }

        return redirect()->route('inbox.items.show', $inboxItem)
            ->with('success', 'Inbox item captured.');
    }

    public function show(InboxItem $inboxItem): Response
    {
        $this->authorize('view', $inboxItem);

        $inboxItem->load('user');

        return Inertia::render('inbox/items/show', [
            'item' => $inboxItem,
        ]);
    }

    public function edit(InboxItem $inboxItem): Response
    {
        $this->authorize('update', $inboxItem);

        return Inertia::render('inbox/items/edit', [
            'item' => $inboxItem,
        ]);
    }

    public function update(UpdateInboxItemRequest $request, InboxItem $inboxItem): RedirectResponse
    {
        $this->authorize('update', $inboxItem);

        $inboxItem->update($request->validated());

        return redirect()->route('inbox.items.show', $inboxItem)
            ->with('success', 'Inbox item updated.');
    }

    public function destroy(InboxItem $inboxItem): RedirectResponse
    {
        $this->authorize('delete', $inboxItem);

        $inboxItem->deleteWithChildren();

        $this->flashUndo('Inbox item deleted.', 'inbox-items', $inboxItem->id);

        return redirect()->route('inbox.index');
    }

    public function process(InboxItem $inboxItem): RedirectResponse
    {
        $this->authorize('update', $inboxItem);

        $inboxItem->update([
            'status' => InboxItemStatus::Processed,
            'processed_at' => now(),
        ]);

        return back()->with('success', 'Inbox item marked as processed.');
    }

    public function reopen(InboxItem $inboxItem): RedirectResponse
    {
        $this->authorize('update', $inboxItem);

        $inboxItem->update([
            'status' => InboxItemStatus::Unread,
            'processed_at' => null,
        ]);

        return back()->with('success', 'Inbox item reopened.');
    }

    public function convert(ConvertInboxItemRequest $request, InboxItem $inboxItem): RedirectResponse
    {
        $this->authorize('update', $inboxItem);

        if ($inboxItem->converted_to !== null) {
            return back()->with('success', 'Inbox item has already been converted.');
        }

        $target = $request->string('target')->toString();

        if ($target === 'todo') {
            $todo = DB::transaction(function () use ($inboxItem): Todo {
                $todo = Todo::create([
                    'user_id' => $inboxItem->user_id,
                    'title' => $inboxItem->title,
                    'description' => $inboxItem->content,
                    'status' => TodoStatus::Todo,
                    'priority' => Priority::Medium,
                    'due_date' => now()->endOfDay(),
                ]);
                $inboxItem->update([
                    'status' => InboxItemStatus::Processed,
                    'processed_at' => now(),
                    'converted_to' => 'todo',
                    'converted_id' => $todo->id,
                ]);

                return $todo;
            });

            return redirect()->route('todos.show', $todo)
                ->with('success', 'Inbox item converted to a todo.');
        }

        $note = DB::transaction(function () use ($inboxItem): Note {
            $note = Note::create([
                'user_id' => $inboxItem->user_id,
                'title' => $inboxItem->title,
                'content' => $inboxItem->content ?: $inboxItem->title,
            ]);
            $inboxItem->update([
                'status' => InboxItemStatus::Processed,
                'processed_at' => now(),
                'converted_to' => 'note',
                'converted_id' => $note->id,
            ]);

            return $note;
        });

        return redirect()->route('notes.show', $note)
            ->with('success', 'Inbox item converted to a note.');
    }
}

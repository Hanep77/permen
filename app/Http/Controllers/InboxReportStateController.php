<?php

namespace App\Http\Controllers;

use App\Http\Requests\Inbox\UpdateInboxReportStateRequest;
use App\Models\InboxReportState;
use Illuminate\Http\RedirectResponse;

class InboxReportStateController extends Controller
{
    public function __invoke(UpdateInboxReportStateRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $state = InboxReportState::firstOrNew([
            'user_id' => $request->user()->id,
            'report_key' => $validated['key'],
        ]);

        if (array_key_exists('read', $validated)) {
            $state->read_at = $request->boolean('read') ? now() : null;
        }

        if (array_key_exists('archived', $validated)) {
            $isArchived = $request->boolean('archived');
            $state->archived_at = $isArchived ? now() : null;

            if ($isArchived && $state->read_at === null) {
                $state->read_at = now();
            }
        }

        $state->save();

        return back();
    }
}

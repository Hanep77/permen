<?php

namespace App\Http\Controllers;

use App\Actions\Inbox\BuildInboxReports;
use App\Actions\Inbox\GetInboxReportKeys;
use App\Models\InboxItem;
use App\Models\InboxReportState;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InboxController extends Controller
{
    public function __invoke(
        Request $request,
        BuildInboxReports $reportBuilder,
        GetInboxReportKeys $reportKeys,
    ): Response {
        $userId = $request->user()->id;
        $search = $request->string('search')->trim()->toString();
        $itemStatus = $request->string('status')->toString();

        if (! in_array($itemStatus, ['all', 'unread', 'processed'], true)) {
            $itemStatus = 'unread';
        }

        $reportFilter = $request->string('report_filter')->toString();

        if (! in_array($reportFilter, ['all', 'unread', 'archived'], true)) {
            $reportFilter = 'all';
        }

        $generatedReports = collect($reportBuilder->handle($request->user()));
        $reportKeys->remember($request->user(), $generatedReports->pluck('key')->all());
        $states = InboxReportState::where('user_id', $userId)
            ->whereIn('report_key', $generatedReports->pluck('key'))
            ->get()
            ->keyBy('report_key');

        $reports = $generatedReports->map(function (array $report) use ($states): array {
            $state = $states->get($report['key']);

            return [
                ...$report,
                'is_read' => $state?->read_at !== null,
                'is_archived' => $state?->archived_at !== null,
                'read_at' => $state?->read_at?->toIso8601String(),
                'archived_at' => $state?->archived_at?->toIso8601String(),
            ];
        });

        $reportCounts = [
            'all' => $reports->where('is_archived', false)->count(),
            'unread' => $reports->where('is_archived', false)->where('is_read', false)->count(),
            'archived' => $reports->where('is_archived', true)->count(),
        ];

        $visibleReports = match ($reportFilter) {
            'unread' => $reports->where('is_archived', false)->where('is_read', false),
            'archived' => $reports->where('is_archived', true),
            default => $reports->where('is_archived', false),
        };
        $visibleReports = $visibleReports->values()->all();

        $itemsQuery = InboxItem::with('user')->where('user_id', $userId);

        if ($search !== '') {
            $term = '%'.$search.'%';
            $itemsQuery->where(function (Builder $query) use ($term): void {
                $query->where('title', 'like', $term)
                    ->orWhere('content', 'like', $term);
            });
        }

        if ($itemStatus !== 'all') {
            $itemsQuery->where('status', $itemStatus);
        }

        $items = $itemsQuery
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('inbox/index', [
            'reports' => $visibleReports,
            'reportFilter' => $reportFilter,
            'reportCounts' => $reportCounts,
            'items' => $items,
            'filters' => [
                'search' => $search,
                'status' => $itemStatus,
            ],
        ]);
    }
}

<?php

namespace App\Http\Middleware;

use App\Actions\Inbox\GetInboxReportKeys;
use App\Enums\InboxItemStatus;
use App\Models\InboxItem;
use App\Models\InboxReportState;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    public function handle(Request $request, Closure $next)
    {
        if ($request->hasSession()) {
            $success = $request->session()->get('success');

            if (is_string($success) && $success !== '') {
                Inertia::flash('toast', [
                    'id' => (string) Str::uuid(),
                    'type' => 'success',
                    'message' => $success,
                ]);
                $request->session()->forget('success');
            }
        }

        return parent::handle($request, $next);
    }

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'desktop' => (bool) config('nativephp-internal.running'),
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'notifications' => function () use ($request): ?array {
                $user = $request->user();

                if ($user === null) {
                    return null;
                }

                return [
                    'unread_count' => $user->unreadNotifications()->count(),
                    'items' => $user->notifications()
                        ->latest()
                        ->limit(10)
                        ->get()
                        ->map(fn ($notification): array => [
                            'id' => $notification->id,
                            'title' => $notification->data['title'] ?? 'Reminder',
                            'message' => $notification->data['message'] ?? '',
                            'lines' => $notification->data['lines'] ?? [],
                            'read_at' => $notification->read_at?->toIso8601String(),
                            'created_at' => $notification->created_at?->toIso8601String(),
                        ])
                        ->all(),
                ];
            },
            'inbox' => function () use ($request): ?array {
                $user = $request->user();

                if ($user === null) {
                    return null;
                }

                $reportKeys = app(GetInboxReportKeys::class)->handle($user);
                $states = InboxReportState::where('user_id', $user->id)
                    ->whereIn('report_key', $reportKeys)
                    ->get()
                    ->keyBy('report_key');
                $unreadReports = collect($reportKeys)->filter(function (string $key) use ($states): bool {
                    $state = $states->get($key);

                    return $state === null
                        || ($state->read_at === null && $state->archived_at === null);
                })->count();
                $unreadItems = InboxItem::where('user_id', $user->id)
                    ->where('status', InboxItemStatus::Unread->value)
                    ->count();

                return [
                    'unread_count' => $unreadReports + $unreadItems,
                ];
            },
        ];
    }
}

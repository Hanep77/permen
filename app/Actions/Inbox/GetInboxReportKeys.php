<?php

namespace App\Actions\Inbox;

use App\Models\User;
use Illuminate\Support\Facades\Cache;

class GetInboxReportKeys
{
    private const TTL_SECONDS = 60;

    /**
     * @return list<string>
     */
    public function handle(User $user): array
    {
        $keys = Cache::remember(self::cacheKey($user->id), self::TTL_SECONDS, function () use ($user): array {
            return array_values(collect(app(BuildInboxReports::class)->handle($user))->pluck('key')->all());
        });

        return array_values(
            collect($keys)
                ->map(fn (mixed $key): string => (string) $key)
                ->all(),
        );
    }

    /**
     * @param  array<int, mixed>  $keys
     */
    public function remember(User $user, array $keys): void
    {
        Cache::put(
            self::cacheKey($user->id),
            array_values(array_map(static fn (mixed $key): string => (string) $key, $keys)),
            self::TTL_SECONDS,
        );
    }

    public static function forgetFor(int $userId): void
    {
        Cache::forget(self::cacheKey($userId));
    }

    private static function cacheKey(int $userId): string
    {
        return 'inbox:report-keys:'.$userId;
    }
}

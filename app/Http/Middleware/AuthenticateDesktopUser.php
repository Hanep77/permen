<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateDesktopUser
{
    /**
     * Automatically sign in the local user when running as a desktop app.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! config('nativephp-internal.running') || Auth::check()) {
            return $next($request);
        }

        $user = User::query()->orderBy('id')->first();

        if ($user === null) {
            $user = new User([
                'name' => 'Local User',
                'email' => 'local@permen.app',
                'password' => Str::password(32),
            ]);
            $user->email_verified_at = now();
            $user->save();
        }

        if ($user->email_verified_at === null) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        Auth::login($user, true);

        return $next($request);
    }
}

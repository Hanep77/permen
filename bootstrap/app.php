<?php

use App\Http\Middleware\AuthenticateDesktopUser;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->web(append: [
            AuthenticateDesktopUser::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->prependToPriorityList(AuthenticatesRequests::class, AuthenticateDesktopUser::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();

// Laravel only treats paths starting with "/" or "\" as absolute. NativePHP sets
// the cache path variables to Windows paths like "C:\Users\...", which would
// otherwise be resolved relative to the application base path.
foreach (range('A', 'Z') as $drive) {
    foreach ([$drive, strtolower($drive)] as $letter) {
        $app->addAbsoluteCachePathPrefix($letter.':\\');
        $app->addAbsoluteCachePathPrefix($letter.':/');
    }
}

return $app;

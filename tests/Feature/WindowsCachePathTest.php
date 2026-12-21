<?php

test('windows absolute cache paths are not resolved relative to the base path', function () {
    $key = 'APP_PACKAGES_CACHE';
    $previous = getenv($key);
    $path = 'C:\\Users\\Local\\AppData\\Roaming\\permen\\bootstrap\\cache\\packages.php';

    putenv("{$key}={$path}");

    try {
        expect(app()->getCachedPackagesPath())->toBe($path);
    } finally {
        $previous === false ? putenv($key) : putenv("{$key}={$previous}");
    }
});

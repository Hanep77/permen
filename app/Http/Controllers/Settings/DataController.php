<?php

namespace App\Http\Controllers\Settings;

use App\Actions\Backup\ExportWorkspaceBackup;
use App\Actions\Backup\ImportWorkspaceBackup;
use App\Actions\Backup\WorkspaceBackupSchema;
use App\Exceptions\InvalidBackupException;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use JsonException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DataController extends Controller
{
    /**
     * Show the user's data backup settings page.
     */
    public function edit(Request $request): Response
    {
        $userId = $request->user()->id;
        $counts = [];
        $totalRecords = 0;

        foreach (WorkspaceBackupSchema::tables() as $table => $definition) {
            if (! $definition['owned'] || $table === 'inbox_report_states') {
                continue;
            }

            $query = DB::table($table)->where('user_id', $userId);

            if (Schema::hasColumn($table, 'deleted_at')) {
                $query->whereNull('deleted_at');
            }

            $count = $query->count();
            $counts[$table] = $count;
            $totalRecords += $count;
        }

        return Inertia::render('settings/data', [
            'counts' => $counts,
            'totalRecords' => $totalRecords,
        ]);
    }

    /**
     * Download the user's workspace data as a JSON backup.
     */
    public function export(Request $request, ExportWorkspaceBackup $exporter): StreamedResponse
    {
        $validated = $request->validate([
            'sections' => ['sometimes', 'array', 'min:1'],
            'sections.*' => ['string', Rule::in(WorkspaceBackupSchema::exportableCategories())],
        ]);

        /** @var list<string>|null $categories */
        $categories = null;

        if (isset($validated['sections']) && is_array($validated['sections'])) {
            $categories = array_values(array_unique(array_map(
                static fn (mixed $section): string => is_string($section) ? $section : '',
                $validated['sections'],
            )));
        }

        $backup = $exporter->handle($request->user(), $categories);
        $filename = 'permen-backup-'.now()->format('Y-m-d-His').'.json';

        return response()->streamDownload(function () use ($backup): void {
            echo json_encode(
                $backup,
                JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR,
            );
        }, $filename, [
            'Content-Type' => 'application/json',
        ]);
    }

    /**
     * Import a JSON backup into the user's workspace.
     */
    public function import(Request $request, ImportWorkspaceBackup $importer): RedirectResponse
    {
        $request->validate([
            'backup' => ['required', 'file', 'max:51200'],
        ]);

        $file = $request->file('backup');

        if ($file === null) {
            throw ValidationException::withMessages([
                'backup' => 'Please choose a backup file to import.',
            ]);
        }

        $contents = $file->get();

        if ($contents === false) {
            throw ValidationException::withMessages([
                'backup' => 'The backup file could not be read.',
            ]);
        }

        try {
            $payload = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            throw ValidationException::withMessages([
                'backup' => 'The backup file must contain valid JSON.',
            ]);
        }

        if (! is_array($payload)) {
            throw ValidationException::withMessages([
                'backup' => 'The backup file must contain a JSON object.',
            ]);
        }

        try {
            $result = $importer->handle($request->user(), $payload);
        } catch (InvalidBackupException $exception) {
            throw ValidationException::withMessages([
                'backup' => $exception->getMessage(),
            ]);
        }

        Inertia::flash('toast', [
            'id' => (string) Str::uuid(),
            'type' => 'success',
            'message' => $this->importMessage($result),
        ]);

        return back();
    }

    /**
     * @param  array{imported: int, skipped: int}  $result
     */
    private function importMessage(array $result): string
    {
        $imported = $result['imported'];
        $skipped = $result['skipped'];

        if ($imported === 0 && $skipped === 0) {
            return 'The backup file contains no records.';
        }

        if ($skipped === 0) {
            return "Backup imported: {$imported} ".Str::plural('record', $imported).' added.';
        }

        return "Backup imported: {$imported} added, {$skipped} ".Str::plural('duplicate', $skipped).' skipped.';
    }
}

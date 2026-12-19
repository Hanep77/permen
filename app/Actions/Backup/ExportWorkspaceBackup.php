<?php

namespace App\Actions\Backup;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use JsonException;

/**
 * @phpstan-import-type TableDefinition from WorkspaceBackupSchema
 */
class ExportWorkspaceBackup
{
    /**
     * @param  list<string>|null  $categories  Category keys to include, or null for all
     * @return array{
     *     format: string,
     *     version: int,
     *     exported_at: string,
     *     data: array<string, list<array<string, mixed>>>
     * }
     */
    public function handle(User $user, ?array $categories = null): array
    {
        $tables = WorkspaceBackupSchema::tables();
        $includedTables = $this->resolveIncludedTables($tables, $categories);
        $data = [];
        $idsByTable = [];

        foreach ($tables as $table => $definition) {
            if (! in_array($table, $includedTables, true)) {
                $data[$table] = [];
                $idsByTable[$table] = [];

                continue;
            }

            $query = DB::table($table);

            if ($definition['owned']) {
                $query->where('user_id', $user->id);
            } else {
                $parentColumn = array_key_first($definition['references']);

                if ($parentColumn === null) {
                    $data[$table] = [];
                    $idsByTable[$table] = [];

                    continue;
                }

                $parentTable = $definition['references'][$parentColumn];
                $parentIds = $idsByTable[$parentTable] ?? [];

                if ($parentIds === []) {
                    $data[$table] = [];
                    $idsByTable[$table] = [];

                    continue;
                }

                $query->whereIn($parentColumn, $parentIds);
            }

            if (Schema::hasColumn($table, 'deleted_at')) {
                $query->whereNull('deleted_at');
            }

            $columns = array_merge(['id'], $definition['columns']);
            $records = [];

            foreach ($query->orderBy('id')->get($columns) as $row) {
                $record = [];

                foreach ($columns as $column) {
                    $value = $row->{$column};

                    if (in_array($column, $definition['booleans'], true)) {
                        $value = (bool) $value;
                    } elseif (in_array($column, $definition['json'], true)) {
                        $value = $this->decodeJson($value);
                    } elseif ($value !== null && $this->isIntegerColumn($column)) {
                        $value = (int) $value;
                    }

                    $record[$column] = $value;
                }

                foreach ($definition['references'] as $column => $referencedTable) {
                    if ($record[$column] !== null && ! in_array($referencedTable, $includedTables, true)) {
                        $record[$column] = null;
                    }
                }

                if ($table === 'inbox_items' && $record['converted_id'] !== null && is_string($record['converted_to'])) {
                    $targetTable = $record['converted_to'] === 'todo' ? 'todos' : 'notes';

                    if (! in_array($targetTable, $includedTables, true)) {
                        $record['converted_to'] = null;
                        $record['converted_id'] = null;
                    }
                }

                $records[] = $record;
            }

            $data[$table] = $records;
            $idsByTable[$table] = array_map(
                fn (array $record): int => (int) $record['id'],
                $records,
            );
        }

        return [
            'format' => WorkspaceBackupSchema::FORMAT,
            'version' => WorkspaceBackupSchema::VERSION,
            'exported_at' => now()->toIso8601String(),
            'data' => $data,
        ];
    }

    /**
     * @param  array<string, TableDefinition>  $tables
     * @param  list<string>|null  $categories
     * @return list<string>
     */
    private function resolveIncludedTables(array $tables, ?array $categories): array
    {
        if ($categories === null) {
            return array_keys($tables);
        }

        $selectedCategories = array_values(array_unique($categories));

        return array_values(array_filter(
            array_keys($tables),
            fn (string $table): bool => in_array(
                WorkspaceBackupSchema::categoryForTable($table, $tables[$table]),
                $selectedCategories,
                true,
            ),
        ));
    }

    private function isIntegerColumn(string $column): bool
    {
        return $column === 'id'
            || str_ends_with($column, '_id')
            || in_array($column, ['recurrence_interval', 'recurrence_month_day'], true);
    }

    private function decodeJson(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        try {
            $decoded = json_decode($value, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }

        return is_array($decoded) ? $decoded : null;
    }
}

<?php

namespace App\Actions\Backup;

use App\Exceptions\InvalidBackupException;
use App\Models\User;
use BackedEnum;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use JsonException;
use Throwable;

/**
 * @phpstan-import-type TableDefinition from WorkspaceBackupSchema
 */
class ImportWorkspaceBackup
{
    /**
     * Import a workspace backup into the given user's workspace.
     *
     * Records are added alongside existing data. Records that already exist
     * are skipped, and relationships are remapped when ids collide.
     *
     * @param  array<mixed>  $payload
     * @return array{imported: int, skipped: int}
     *
     * @throws InvalidBackupException
     */
    public function handle(User $user, array $payload): array
    {
        $this->validatePayload($payload);

        /** @var array<string, mixed> $data */
        $data = $payload['data'];

        try {
            return DB::transaction(function () use ($user, $data): array {
                return $this->importData($user, $data);
            });
        } catch (InvalidBackupException $exception) {
            throw $exception;
        } catch (Throwable $exception) {
            report($exception);

            throw new InvalidBackupException(
                'The backup file contains data that could not be imported. No changes were made.',
                0,
                $exception,
            );
        }
    }

    /**
     * @param  array<mixed>  $payload
     */
    private function validatePayload(array $payload): void
    {
        if (($payload['format'] ?? null) !== WorkspaceBackupSchema::FORMAT) {
            throw new InvalidBackupException('This file is not a PERMEN backup.');
        }

        $version = $payload['version'] ?? null;

        if (! is_int($version) || $version < 1) {
            throw new InvalidBackupException('The backup file is missing a valid version.');
        }

        if ($version > WorkspaceBackupSchema::VERSION) {
            throw new InvalidBackupException('This backup was created with a newer version of PERMEN and cannot be imported.');
        }

        if (! is_array($payload['data'] ?? null)) {
            throw new InvalidBackupException('The backup file does not contain workspace data.');
        }
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{imported: int, skipped: int}
     */
    private function importData(User $user, array $data): array
    {
        $idMaps = [];
        $imported = 0;
        $skipped = 0;
        $now = now()->toDateTimeString();

        foreach (WorkspaceBackupSchema::tables() as $table => $definition) {
            $rows = $data[$table] ?? [];

            if (! is_array($rows) || ! array_is_list($rows)) {
                throw new InvalidBackupException("The backup file has an invalid \"{$table}\" section.");
            }

            $idMaps[$table] = [];

            foreach ($rows as $index => $row) {
                $recordNumber = $index + 1;

                if (! is_array($row)) {
                    throw new InvalidBackupException("The backup file has an invalid record in \"{$table}\" at record #{$recordNumber}.");
                }

                $sourceId = $this->normalizePositiveInt(
                    $row['id'] ?? null,
                    $table,
                    $recordNumber,
                    'id',
                );

                if ($sourceId === null) {
                    throw new InvalidBackupException("The backup file has an invalid record id in \"{$table}\" at record #{$recordNumber}.");
                }

                $attributes = $this->extractAttributes($table, $definition, $row, $recordNumber, $now);

                if (! $this->resolveReferences($table, $definition, $attributes, $idMaps, $recordNumber)) {
                    $skipped++;

                    continue;
                }

                if ($table === 'inbox_items') {
                    $this->resolveInboxConversion($attributes, $row, $idMaps, $recordNumber);
                }

                if ($definition['owned']) {
                    $attributes['user_id'] = $user->id;
                }

                $existingId = $this->findDuplicateId(
                    $table,
                    $definition,
                    $attributes,
                    $sourceId,
                    $user->id,
                );

                if ($existingId !== null) {
                    $idMaps[$table][$sourceId] = $existingId;
                    $skipped++;

                    continue;
                }

                $idMaps[$table][$sourceId] = $this->insertRecord($table, $attributes, $sourceId);
                $imported++;
            }
        }

        return [
            'imported' => $imported,
            'skipped' => $skipped,
        ];
    }

    /**
     * @param  TableDefinition  $definition
     * @param  array<mixed>  $row
     * @return array<string, mixed>
     */
    private function extractAttributes(
        string $table,
        array $definition,
        array $row,
        int $recordNumber,
        string $now,
    ): array {
        $attributes = [];

        foreach ($definition['columns'] as $column) {
            $value = $row[$column] ?? null;

            if (array_key_exists($column, $definition['enums'])) {
                $value = $this->normalizeEnum(
                    $value,
                    $definition['enums'][$column],
                    $table,
                    $recordNumber,
                    $column,
                );
            } elseif (array_key_exists($column, $definition['allowed'])) {
                if ($value !== null && (! is_string($value) || ! in_array($value, $definition['allowed'][$column], true))) {
                    throw new InvalidBackupException("Invalid value for \"{$column}\" in \"{$table}\" at record #{$recordNumber}.");
                }
            } elseif (in_array($column, $definition['json'], true)) {
                if ($value !== null) {
                    if (! is_array($value)) {
                        throw new InvalidBackupException("Invalid value for \"{$column}\" in \"{$table}\" at record #{$recordNumber}.");
                    }

                    try {
                        $value = json_encode($value, JSON_THROW_ON_ERROR);
                    } catch (JsonException) {
                        throw new InvalidBackupException("Invalid value for \"{$column}\" in \"{$table}\" at record #{$recordNumber}.");
                    }
                }
            } elseif (in_array($column, $definition['booleans'], true)) {
                if ($value !== null) {
                    if (! is_bool($value) && ! in_array($value, [0, 1], true)) {
                        throw new InvalidBackupException("Invalid value for \"{$column}\" in \"{$table}\" at record #{$recordNumber}.");
                    }

                    $value = (bool) $value;
                }
            }

            $attributes[$column] = $value;
        }

        $attributes['created_at'] ??= $now;
        $attributes['updated_at'] ??= $attributes['created_at'];

        return $attributes;
    }

    /**
     * @param  class-string<BackedEnum>  $enumClass
     */
    private function normalizeEnum(
        mixed $value,
        string $enumClass,
        string $table,
        int $recordNumber,
        string $column,
    ): ?string {
        if ($value === null) {
            return null;
        }

        $allowedValues = array_map(
            fn (BackedEnum $case): string => (string) $case->value,
            $enumClass::cases(),
        );

        if (! is_string($value) || ! in_array($value, $allowedValues, true)) {
            throw new InvalidBackupException("Invalid value for \"{$column}\" in \"{$table}\" at record #{$recordNumber}.");
        }

        return $value;
    }

    /**
     * @param  TableDefinition  $definition
     * @param  array<string, mixed>  $attributes
     * @param  array<string, array<int, int>>  $idMaps
     */
    private function resolveReferences(
        string $table,
        array $definition,
        array &$attributes,
        array $idMaps,
        int $recordNumber,
    ): bool {
        foreach ($definition['references'] as $column => $referencedTable) {
            $sourceReference = $attributes[$column];

            if ($sourceReference === null) {
                if (! $definition['owned']) {
                    return false;
                }

                continue;
            }

            $normalizedReference = $this->normalizePositiveInt(
                $sourceReference,
                $table,
                $recordNumber,
                $column,
            );

            if ($normalizedReference === null) {
                throw new InvalidBackupException("Invalid value for \"{$column}\" in \"{$table}\" at record #{$recordNumber}.");
            }

            $mappedReference = $idMaps[$referencedTable][$normalizedReference] ?? null;

            if ($mappedReference === null) {
                if (! $definition['owned']) {
                    return false;
                }

                $attributes[$column] = null;

                continue;
            }

            $attributes[$column] = $mappedReference;
        }

        return true;
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<mixed>  $row
     * @param  array<string, array<int, int>>  $idMaps
     */
    private function resolveInboxConversion(
        array &$attributes,
        array $row,
        array $idMaps,
        int $recordNumber,
    ): void {
        $convertedTo = $attributes['converted_to'];
        $convertedId = $row['converted_id'] ?? null;

        if (! is_string($convertedTo) || $convertedId === null) {
            $attributes['converted_to'] = null;
            $attributes['converted_id'] = null;

            return;
        }

        $normalizedConvertedId = $this->normalizePositiveInt(
            $convertedId,
            'inbox_items',
            $recordNumber,
            'converted_id',
        );

        if ($normalizedConvertedId === null) {
            throw new InvalidBackupException("Invalid value for \"converted_id\" in \"inbox_items\" at record #{$recordNumber}.");
        }

        $targetTable = $convertedTo === 'todo' ? 'todos' : 'notes';
        $mappedConvertedId = $idMaps[$targetTable][$normalizedConvertedId] ?? null;

        if ($mappedConvertedId === null) {
            $attributes['converted_to'] = null;
            $attributes['converted_id'] = null;

            return;
        }

        $attributes['converted_id'] = $mappedConvertedId;
    }

    /**
     * @param  TableDefinition  $definition
     * @param  array<string, mixed>  $attributes
     */
    private function findDuplicateId(
        string $table,
        array $definition,
        array $attributes,
        int $sourceId,
        int $userId,
    ): ?int {
        foreach ($definition['unique'] as $columns) {
            $query = DB::table($table);
            $hasNull = false;

            foreach ($columns as $column) {
                $value = $attributes[$column] ?? null;

                if ($value === null) {
                    $hasNull = true;
                    break;
                }

                $query->where($column, $value);
            }

            if ($hasNull) {
                continue;
            }

            $existingId = $query->value('id');

            if ($existingId !== null) {
                return (int) $existingId;
            }
        }

        $query = DB::table($table)->where('id', $sourceId);

        if (Schema::hasColumn($table, 'deleted_at')) {
            $query->whereNull('deleted_at');
        }

        $existing = $query->first();

        if ($existing === null) {
            return null;
        }

        if ($definition['owned']) {
            return (int) $existing->user_id === $userId ? (int) $existing->id : null;
        }

        $parentColumn = array_key_first($definition['references']);

        if ($parentColumn === null) {
            return null;
        }

        return (int) $existing->{$parentColumn} === (int) $attributes[$parentColumn]
            ? (int) $existing->id
            : null;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function insertRecord(string $table, array $attributes, int $sourceId): int
    {
        if (DB::table($table)->where('id', $sourceId)->exists()) {
            return (int) DB::table($table)->insertGetId($attributes);
        }

        $attributes = ['id' => $sourceId] + $attributes;

        DB::table($table)->insert($attributes);

        return $sourceId;
    }

    private function normalizePositiveInt(
        mixed $value,
        string $table,
        int $recordNumber,
        string $column,
    ): ?int {
        if (is_string($value) && ctype_digit($value)) {
            $value = (int) $value;
        }

        if (! is_int($value) || $value <= 0) {
            return null;
        }

        return $value;
    }
}

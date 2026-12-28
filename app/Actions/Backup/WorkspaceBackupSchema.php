<?php

namespace App\Actions\Backup;

use App\Enums\EstimatedValue;
use App\Enums\GoalStatus;
use App\Enums\HabitFrequency;
use App\Enums\HabitStatus;
use App\Enums\InboxItemStatus;
use App\Enums\JournalMood;
use App\Enums\LearningItemType;
use App\Enums\OpportunityStatus;
use App\Enums\Priority;
use App\Enums\ProjectStatus;
use App\Enums\QuestionDifficulty;
use App\Enums\ResourceType;
use App\Enums\ScheduleRecurrence;
use App\Enums\TodoStatus;
use App\Enums\TransactionType;
use BackedEnum;

/**
 * @phpstan-type TableDefinition array{
 *     columns: list<string>,
 *     owned: bool,
 *     references: array<string, string>,
 *     enums: array<string, class-string<BackedEnum>>,
 *     allowed: array<string, list<string>>,
 *     json: list<string>,
 *     booleans: list<string>,
 *     unique: list<list<string>>
 * }
 */
final class WorkspaceBackupSchema
{
    public const FORMAT = 'permen-backup';

    public const VERSION = 1;

    /**
     * Tables in dependency order. "owned" tables have a user_id column;
     * the remaining tables are children referenced through a required parent.
     *
     * @return array<string, TableDefinition>
     */
    public static function tables(): array
    {
        return [
            'goals' => self::definition(
                columns: ['title', 'description', 'status', 'start_date', 'target_date', 'completed_at', 'created_at', 'updated_at'],
                owned: true,
                enums: ['status' => GoalStatus::class],
            ),
            'projects' => self::definition(
                columns: ['goal_id', 'title', 'description', 'status', 'start_date', 'target_date', 'completed_at', 'created_at', 'updated_at'],
                owned: true,
                references: ['goal_id' => 'goals'],
                enums: ['status' => ProjectStatus::class],
            ),
            'learning_items' => self::definition(
                columns: ['goal_id', 'title', 'description', 'type', 'start_at', 'completed_at', 'created_at', 'updated_at'],
                owned: true,
                references: ['goal_id' => 'goals'],
                enums: ['type' => LearningItemType::class],
            ),
            'notes' => self::definition(
                columns: ['project_id', 'goal_id', 'learning_item_id', 'title', 'content', 'created_at', 'updated_at'],
                owned: true,
                references: ['project_id' => 'projects', 'goal_id' => 'goals', 'learning_item_id' => 'learning_items'],
            ),
            'resources' => self::definition(
                columns: ['project_id', 'goal_id', 'learning_item_id', 'title', 'description', 'url', 'type', 'created_at', 'updated_at'],
                owned: true,
                references: ['project_id' => 'projects', 'goal_id' => 'goals', 'learning_item_id' => 'learning_items'],
                enums: ['type' => ResourceType::class],
            ),
            'todos' => self::definition(
                columns: ['project_id', 'goal_id', 'learning_item_id', 'title', 'description', 'status', 'priority', 'due_date', 'completed_at', 'created_at', 'updated_at'],
                owned: true,
                references: ['project_id' => 'projects', 'goal_id' => 'goals', 'learning_item_id' => 'learning_items'],
                enums: ['status' => TodoStatus::class, 'priority' => Priority::class],
            ),
            'opportunities' => self::definition(
                columns: ['goal_id', 'project_id', 'title', 'description', 'status', 'source', 'priority', 'estimated_value', 'next_action', 'due_date', 'created_at', 'updated_at'],
                owned: true,
                references: ['goal_id' => 'goals', 'project_id' => 'projects'],
                enums: [
                    'status' => OpportunityStatus::class,
                    'priority' => Priority::class,
                    'estimated_value' => EstimatedValue::class,
                ],
            ),
            'schedules' => self::definition(
                columns: ['title', 'description', 'location', 'starts_at', 'ends_at', 'all_day', 'recurrence', 'recurrence_interval', 'recurrence_days', 'recurrence_month_day', 'recurrence_ends_at', 'created_at', 'updated_at'],
                owned: true,
                enums: ['recurrence' => ScheduleRecurrence::class],
                json: ['recurrence_days'],
                booleans: ['all_day'],
            ),
            'schedule_exceptions' => self::definition(
                columns: ['schedule_id', 'date', 'created_at', 'updated_at'],
                owned: false,
                references: ['schedule_id' => 'schedules'],
                unique: [['schedule_id', 'date']],
            ),
            'events' => self::definition(
                columns: ['title', 'description', 'location', 'url', 'starts_at', 'ends_at', 'all_day', 'created_at', 'updated_at'],
                owned: true,
                booleans: ['all_day'],
            ),
            'journal_entries' => self::definition(
                columns: ['entry_date', 'title', 'content', 'mood', 'created_at', 'updated_at'],
                owned: true,
                enums: ['mood' => JournalMood::class],
            ),
            'habits' => self::definition(
                columns: ['title', 'description', 'frequency', 'status', 'start_date', 'created_at', 'updated_at'],
                owned: true,
                enums: ['frequency' => HabitFrequency::class, 'status' => HabitStatus::class],
            ),
            'habit_check_ins' => self::definition(
                columns: ['habit_id', 'date', 'created_at', 'updated_at'],
                owned: false,
                references: ['habit_id' => 'habits'],
                unique: [['habit_id', 'date']],
            ),
            'question_banks' => self::definition(
                columns: ['title', 'description', 'created_at', 'updated_at'],
                owned: true,
            ),
            'questions' => self::definition(
                columns: ['question_bank_id', 'question', 'answer', 'explanation', 'difficulty', 'created_at', 'updated_at'],
                owned: false,
                references: ['question_bank_id' => 'question_banks'],
                enums: ['difficulty' => QuestionDifficulty::class],
            ),
            'transactions' => self::definition(
                columns: ['title', 'type', 'amount', 'category', 'transaction_date', 'notes', 'created_at', 'updated_at'],
                owned: true,
                enums: ['type' => TransactionType::class],
            ),
            'people' => self::definition(
                columns: ['name', 'relationship', 'email', 'phone', 'birthday', 'last_contacted_at', 'notes', 'created_at', 'updated_at'],
                owned: true,
            ),
            'person_contacts' => self::definition(
                columns: ['person_id', 'label', 'value', 'created_at', 'updated_at'],
                owned: false,
                references: ['person_id' => 'people'],
            ),
            'inbox_items' => self::definition(
                columns: ['title', 'content', 'status', 'processed_at', 'converted_to', 'converted_id', 'created_at', 'updated_at'],
                owned: true,
                enums: ['status' => InboxItemStatus::class],
                allowed: ['converted_to' => ['todo', 'note']],
            ),
            'inbox_report_states' => self::definition(
                columns: ['report_key', 'read_at', 'archived_at', 'created_at', 'updated_at'],
                owned: true,
                unique: [['user_id', 'report_key']],
            ),
        ];
    }

    /**
     * The user-facing category that owns a table. Child tables inherit their
     * parent's category, and internal state tables can share a category.
     *
     * @param  TableDefinition  $definition
     */
    public static function categoryForTable(string $table, array $definition): string
    {
        if ($table === 'inbox_report_states') {
            return 'inbox_items';
        }

        if ($definition['owned']) {
            return $table;
        }

        $parentColumn = array_key_first($definition['references']);

        if ($parentColumn === null) {
            return $table;
        }

        return $definition['references'][$parentColumn];
    }

    /**
     * @return list<string>
     */
    public static function exportableCategories(): array
    {
        $categories = [];

        foreach (self::tables() as $table => $definition) {
            if (self::categoryForTable($table, $definition) === $table) {
                $categories[] = $table;
            }
        }

        return $categories;
    }

    /**
     * @param  list<string>  $columns
     * @param  array<string, string>  $references
     * @param  array<string, class-string<BackedEnum>>  $enums
     * @param  array<string, list<string>>  $allowed
     * @param  list<string>  $json
     * @param  list<string>  $booleans
     * @param  list<list<string>>  $unique
     * @return TableDefinition
     */
    private static function definition(
        array $columns,
        bool $owned,
        array $references = [],
        array $enums = [],
        array $allowed = [],
        array $json = [],
        array $booleans = [],
        array $unique = [],
    ): array {
        return [
            'columns' => $columns,
            'owned' => $owned,
            'references' => $references,
            'enums' => $enums,
            'allowed' => $allowed,
            'json' => $json,
            'booleans' => $booleans,
            'unique' => $unique,
        ];
    }
}

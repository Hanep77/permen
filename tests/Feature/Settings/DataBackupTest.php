<?php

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
use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\HabitCheckIn;
use App\Models\InboxItem;
use App\Models\InboxReportState;
use App\Models\JournalEntry;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Person;
use App\Models\PersonContact;
use App\Models\Project;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Models\Resource;
use App\Models\Schedule;
use App\Models\ScheduleException;
use App\Models\Todo;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @return array<string, mixed>
 */
function createBackupWorkspace(User $user): array
{
    $goal = Goal::factory()->for($user)->create([
        'title' => 'Backup goal',
        'status' => GoalStatus::Active->value,
    ]);
    $project = Project::factory()->for($user)->for($goal)->create([
        'title' => 'Backup project',
        'status' => ProjectStatus::Active->value,
    ]);
    $learningItem = LearningItem::factory()->for($user)->for($goal)->create([
        'title' => 'Backup learning item',
        'type' => LearningItemType::Book->value,
    ]);
    $note = Note::factory()->for($user)->create([
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'learning_item_id' => $learningItem->id,
        'title' => 'Backup note',
    ]);
    $resource = Resource::factory()->for($user)->create([
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'learning_item_id' => $learningItem->id,
        'title' => 'Backup resource',
        'type' => ResourceType::Website->value,
    ]);
    $todo = Todo::factory()->for($user)->create([
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'learning_item_id' => $learningItem->id,
        'title' => 'Backup todo',
        'status' => TodoStatus::InProgress->value,
        'priority' => Priority::High->value,
    ]);
    $opportunity = Opportunity::factory()->for($user)->create([
        'goal_id' => $goal->id,
        'project_id' => $project->id,
        'title' => 'Backup opportunity',
        'status' => OpportunityStatus::Considering->value,
        'priority' => Priority::Medium->value,
        'estimated_value' => EstimatedValue::High->value,
    ]);
    $schedule = Schedule::factory()->for($user)->create([
        'title' => 'Backup schedule',
        'starts_at' => now()->addDay()->setTime(9, 0),
        'ends_at' => now()->addDay()->setTime(10, 0),
        'all_day' => true,
        'recurrence' => ScheduleRecurrence::Weekly->value,
        'recurrence_interval' => 2,
        'recurrence_days' => [1, 3],
        'recurrence_month_day' => null,
        'recurrence_ends_at' => now()->addMonths(2)->toDateString(),
    ]);
    $scheduleException = ScheduleException::factory()->for($schedule)->create([
        'date' => '2026-12-25',
    ]);
    $event = Event::factory()->for($user)->create(['title' => 'Backup event']);
    $journalEntry = JournalEntry::factory()->for($user)->create([
        'title' => 'Backup journal',
        'mood' => JournalMood::Good->value,
    ]);
    $habit = Habit::factory()->for($user)->weekly()->create([
        'title' => 'Backup habit',
        'frequency' => HabitFrequency::Weekly->value,
        'status' => HabitStatus::Active->value,
    ]);
    $habitCheckIn = HabitCheckIn::factory()->for($habit)->create([
        'date' => '2026-12-18',
    ]);
    $questionBank = QuestionBank::factory()->for($user)->create(['title' => 'Backup bank']);
    $question = Question::factory()->for($questionBank)->hard()->create([
        'question' => 'What is the backup question?',
        'difficulty' => QuestionDifficulty::Hard->value,
    ]);
    $transaction = Transaction::factory()->for($user)->income()->create([
        'title' => 'Backup salary',
        'type' => TransactionType::Income->value,
        'amount' => '1500000.00',
    ]);
    $person = Person::factory()->for($user)->create(['name' => 'Backup person']);
    $personContact = PersonContact::factory()->for($person)->create([
        'label' => 'WhatsApp',
        'value' => '+62123456789',
    ]);
    $inboxItem = InboxItem::factory()->for($user)->processed()->create([
        'title' => 'Backup inbox item',
        'status' => InboxItemStatus::Processed->value,
        'converted_to' => 'todo',
        'converted_id' => $todo->id,
    ]);
    $reportState = InboxReportState::create([
        'user_id' => $user->id,
        'report_key' => 'briefing',
        'read_at' => now(),
        'archived_at' => null,
    ]);

    return compact(
        'goal',
        'project',
        'learningItem',
        'note',
        'resource',
        'todo',
        'opportunity',
        'schedule',
        'scheduleException',
        'event',
        'journalEntry',
        'habit',
        'habitCheckIn',
        'questionBank',
        'question',
        'transaction',
        'person',
        'personContact',
        'inboxItem',
        'reportState',
    );
}

function backupUpload(array|string $payload): UploadedFile
{
    $contents = is_string($payload)
        ? $payload
        : json_encode($payload, JSON_THROW_ON_ERROR);

    return UploadedFile::fake()->createWithContent('permen-backup.json', $contents);
}

test('data settings page is displayed with active record counts', function () {
    $user = User::factory()->create();
    Goal::factory()->for($user)->count(2)->create();
    Todo::factory()->for($user)->count(3)->create();
    $deletedGoal = Goal::factory()->for($user)->create();
    $deletedGoal->delete();
    Goal::factory()->for(User::factory()->create())->create();

    $this->actingAs($user)
        ->get(route('data.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('settings/data')
            ->where('counts.goals', 2)
            ->where('counts.todos', 3)
            ->where('totalRecords', 5));
});

test('workspace backup can be exported as json with active records only', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create(['title' => 'Active goal']);
    $project = Project::factory()->for($user)->for($goal)->create(['title' => 'Active project']);
    Note::factory()->for($user)->create(['title' => 'Active note']);
    $deletedGoal = Goal::factory()->for($user)->create(['title' => 'Deleted goal']);
    $deletedGoal->delete();
    Goal::factory()->for(User::factory()->create())->create(['title' => 'Other user goal']);

    $response = $this->actingAs($user)->get(route('data.export'));

    $response
        ->assertOk()
        ->assertHeader('Content-Type', 'application/json')
        ->assertDownload();

    $payload = json_decode($response->streamedContent(), true, 512, JSON_THROW_ON_ERROR);

    expect($payload['format'])->toBe('permen-backup')
        ->and($payload['version'])->toBe(1)
        ->and($payload['exported_at'])->toBeString()
        ->and($payload['data']['goals'])->toHaveCount(1)
        ->and($payload['data']['goals'][0]['id'])->toBe($goal->id)
        ->and($payload['data']['goals'][0]['title'])->toBe('Active goal')
        ->and($payload['data']['projects'][0]['goal_id'])->toBe($goal->id)
        ->and($payload['data']['notes'])->toHaveCount(1);
});

test('backup can be restored into another workspace with relationships intact', function () {
    $source = User::factory()->create();
    createBackupWorkspace($source);

    $export = $this->actingAs($source)->get(route('data.export'));
    $payload = json_decode($export->streamedContent(), true, 512, JSON_THROW_ON_ERROR);

    $target = User::factory()->create();

    $response = $this->actingAs($target)->post(route('data.import'), [
        'backup' => backupUpload($payload),
    ]);

    $response->assertSessionHasNoErrors()->assertRedirect();

    $goal = Goal::where('user_id', $target->id)->sole();
    $project = Project::where('user_id', $target->id)->sole();
    $learningItem = LearningItem::where('user_id', $target->id)->sole();
    $note = Note::where('user_id', $target->id)->sole();
    $resource = Resource::where('user_id', $target->id)->sole();
    $todo = Todo::where('user_id', $target->id)->sole();
    $opportunity = Opportunity::where('user_id', $target->id)->sole();
    $schedule = Schedule::where('user_id', $target->id)->sole();
    $event = Event::where('user_id', $target->id)->sole();
    $journalEntry = JournalEntry::where('user_id', $target->id)->sole();
    $habit = Habit::where('user_id', $target->id)->sole();
    $questionBank = QuestionBank::where('user_id', $target->id)->sole();
    $transaction = Transaction::where('user_id', $target->id)->sole();
    $person = Person::where('user_id', $target->id)->sole();
    $inboxItem = InboxItem::where('user_id', $target->id)->sole();

    expect($goal->title)->toBe('Backup goal')
        ->and($project->goal_id)->toBe($goal->id)
        ->and($learningItem->goal_id)->toBe($goal->id)
        ->and($note->project_id)->toBe($project->id)
        ->and($note->goal_id)->toBe($goal->id)
        ->and($note->learning_item_id)->toBe($learningItem->id)
        ->and($resource->project_id)->toBe($project->id)
        ->and($resource->goal_id)->toBe($goal->id)
        ->and($resource->learning_item_id)->toBe($learningItem->id)
        ->and($todo->project_id)->toBe($project->id)
        ->and($todo->goal_id)->toBe($goal->id)
        ->and($todo->learning_item_id)->toBe($learningItem->id)
        ->and($opportunity->goal_id)->toBe($goal->id)
        ->and($opportunity->project_id)->toBe($project->id)
        ->and($schedule->recurrence_days)->toBe([1, 3])
        ->and($schedule->all_day)->toBeTrue()
        ->and($schedule->recurrence_interval)->toBe(2)
        ->and($schedule->exceptions()->count())->toBe(1)
        ->and($event->title)->toBe('Backup event')
        ->and($journalEntry->mood)->toBe(JournalMood::Good)
        ->and($habit->frequency)->toBe(HabitFrequency::Weekly)
        ->and($habit->checkIns()->count())->toBe(1)
        ->and($questionBank->questions()->count())->toBe(1)
        ->and($questionBank->questions()->sole()->difficulty)->toBe(QuestionDifficulty::Hard)
        ->and($transaction->type)->toBe(TransactionType::Income)
        ->and((float) $transaction->amount)->toBe(1500000.0)
        ->and($person->contacts()->count())->toBe(1)
        ->and($inboxItem->converted_to)->toBe('todo')
        ->and($inboxItem->converted_id)->toBe($todo->id)
        ->and(InboxReportState::where('user_id', $target->id)->where('report_key', 'briefing')->exists())->toBeTrue();
});

test('importing the same backup again skips existing records', function () {
    $user = User::factory()->create();
    createBackupWorkspace($user);

    $export = $this->actingAs($user)->get(route('data.export'));
    $payload = json_decode($export->streamedContent(), true, 512, JSON_THROW_ON_ERROR);

    /** @var array<string, int> $countsBefore */
    $countsBefore = collect($payload['data'])
        ->map(fn (array $rows): int => count($rows))
        ->all();
    $total = array_sum($countsBefore);

    $response = $this->actingAs($user)->post(route('data.import'), [
        'backup' => backupUpload($payload),
    ]);

    $response->assertSessionHasNoErrors()->assertRedirect();

    foreach ($countsBefore as $table => $count) {
        expect(DB::table($table)->count())->toBe($count, "Table {$table} should not change.");
    }

    $this->actingAs($user)
        ->get(route('data.edit'))
        ->assertInertia(fn (Assert $page) => $page
            ->hasFlash('toast.message', "Backup imported: 0 added, {$total} duplicates skipped."));
});

test('import remaps ids and relationships when imported ids are already taken', function () {
    $otherUser = User::factory()->create();
    $otherGoal = Goal::factory()->for($otherUser)->create(['title' => 'Existing goal']);
    $otherProject = Project::factory()->for($otherUser)->for($otherGoal)->create(['title' => 'Existing project']);
    $otherTodo = Todo::factory()->for($otherUser)->create(['title' => 'Existing todo']);

    $target = User::factory()->create();
    $now = now()->toDateTimeString();

    $payload = [
        'format' => 'permen-backup',
        'version' => 1,
        'exported_at' => now()->toIso8601String(),
        'data' => [
            'goals' => [[
                'id' => $otherGoal->id,
                'title' => 'Imported goal',
                'description' => 'Imported description',
                'status' => 'active',
                'start_date' => null,
                'target_date' => null,
                'completed_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]],
            'projects' => [[
                'id' => $otherProject->id,
                'goal_id' => $otherGoal->id,
                'title' => 'Imported project',
                'description' => 'Imported project description',
                'status' => 'active',
                'start_date' => null,
                'target_date' => null,
                'completed_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]],
            'todos' => [[
                'id' => $otherTodo->id,
                'project_id' => $otherProject->id,
                'goal_id' => $otherGoal->id,
                'learning_item_id' => null,
                'title' => 'Imported todo',
                'description' => 'Imported todo description',
                'status' => 'todo',
                'priority' => 'high',
                'due_date' => null,
                'completed_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]],
        ],
    ];

    $response = $this->actingAs($target)->post(route('data.import'), [
        'backup' => backupUpload($payload),
    ]);

    $response->assertSessionHasNoErrors()->assertRedirect();

    $goal = Goal::where('user_id', $target->id)->sole();
    $project = Project::where('user_id', $target->id)->sole();
    $todo = Todo::where('user_id', $target->id)->sole();

    expect($goal->id)->not->toBe($otherGoal->id)
        ->and($project->id)->not->toBe($otherProject->id)
        ->and($todo->id)->not->toBe($otherTodo->id)
        ->and($goal->title)->toBe('Imported goal')
        ->and($project->goal_id)->toBe($goal->id)
        ->and($todo->project_id)->toBe($project->id)
        ->and($todo->goal_id)->toBe($goal->id)
        ->and($todo->priority)->toBe(Priority::High)
        ->and($otherGoal->fresh()->title)->toBe('Existing goal');
});

test('export can include only selected categories', function () {
    $user = User::factory()->create();
    $goal = Goal::factory()->for($user)->create(['title' => 'Selected goal']);
    $project = Project::factory()->for($user)->for($goal)->create(['title' => 'Unselected project']);
    Todo::factory()->for($user)->create([
        'project_id' => $project->id,
        'goal_id' => $goal->id,
        'title' => 'Selected todo',
    ]);
    $schedule = Schedule::factory()->for($user)->create(['title' => 'Selected schedule']);
    ScheduleException::factory()->for($schedule)->create(['date' => '2026-12-25']);
    Note::factory()->for($user)->create(['title' => 'Unselected note']);

    $response = $this->actingAs($user)->get(route('data.export', [
        'sections' => ['goals', 'todos', 'schedules'],
    ]));

    $response->assertOk();

    $payload = json_decode($response->streamedContent(), true, 512, JSON_THROW_ON_ERROR);
    $data = $payload['data'];

    expect($data['goals'])->toHaveCount(1)
        ->and($data['goals'][0]['title'])->toBe('Selected goal')
        ->and($data['todos'])->toHaveCount(1)
        ->and($data['todos'][0]['title'])->toBe('Selected todo')
        ->and($data['todos'][0]['goal_id'])->toBe($goal->id)
        ->and($data['todos'][0]['project_id'])->toBeNull()
        ->and($data['schedules'])->toHaveCount(1)
        ->and($data['schedule_exceptions'])->toHaveCount(1)
        ->and($data['projects'])->toBe([])
        ->and($data['notes'])->toBe([]);

    $target = User::factory()->create();

    $this->actingAs($target)
        ->post(route('data.import'), ['backup' => backupUpload($payload)])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    expect(Goal::where('user_id', $target->id)->count())->toBe(1)
        ->and(Todo::where('user_id', $target->id)->count())->toBe(1)
        ->and(Schedule::where('user_id', $target->id)->count())->toBe(1)
        ->and(Project::where('user_id', $target->id)->count())->toBe(0)
        ->and(Note::where('user_id', $target->id)->count())->toBe(0)
        ->and(ScheduleException::whereHas(
            'schedule',
            fn ($query) => $query->where('user_id', $target->id),
        )->count())->toBe(1);
});

test('export rejects invalid category selections', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from(route('data.edit'))
        ->get(route('data.export', ['sections' => ['not-a-category']]))
        ->assertSessionHasErrors('sections.0')
        ->assertRedirect(route('data.edit'));
});

test('invalid backup files are rejected', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from(route('data.edit'))
        ->post(route('data.import'), ['backup' => backupUpload('{not json')])
        ->assertSessionHasErrors('backup')
        ->assertRedirect(route('data.edit'));

    $this->actingAs($user)
        ->from(route('data.edit'))
        ->post(route('data.import'), [
            'backup' => backupUpload([
                'format' => 'not-permen',
                'version' => 1,
                'data' => [],
            ]),
        ])
        ->assertInvalid(['backup' => 'This file is not a PERMEN backup.'])
        ->assertRedirect(route('data.edit'));

    $this->actingAs($user)
        ->from(route('data.edit'))
        ->post(route('data.import'), [
            'backup' => backupUpload([
                'format' => 'permen-backup',
                'version' => 2,
                'data' => [],
            ]),
        ])
        ->assertInvalid(['backup' => 'created with a newer version'])
        ->assertRedirect(route('data.edit'));
});

test('invalid backup data is rejected without changing the workspace', function () {
    $user = User::factory()->create();
    $now = now()->toDateTimeString();

    $payload = [
        'format' => 'permen-backup',
        'version' => 1,
        'exported_at' => now()->toIso8601String(),
        'data' => [
            'goals' => [
                [
                    'id' => 1,
                    'title' => 'Valid goal',
                    'description' => 'Valid description',
                    'status' => 'active',
                    'start_date' => null,
                    'target_date' => null,
                    'completed_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'id' => 2,
                    'title' => 'Invalid goal',
                    'description' => 'Invalid description',
                    'status' => 'not-a-status',
                    'start_date' => null,
                    'target_date' => null,
                    'completed_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ],
        ],
    ];

    $this->actingAs($user)
        ->from(route('data.edit'))
        ->post(route('data.import'), ['backup' => backupUpload($payload)])
        ->assertInvalid(['backup' => 'Invalid value for "status" in "goals" at record #2.'])
        ->assertRedirect(route('data.edit'));

    expect(Goal::where('user_id', $user->id)->count())->toBe(0);
});

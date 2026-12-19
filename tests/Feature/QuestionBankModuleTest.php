<?php

use App\Models\Question;
use App\Models\QuestionBank;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function questionBankPayload(array $overrides = []): array
{
    return [
        'title' => 'Laravel Fundamentals',
        'description' => 'Core Laravel concepts',
        ...$overrides,
    ];
}

function questionPayload(array $overrides = []): array
{
    return [
        'question' => 'What is the service container?',
        'answer' => 'It resolves class dependencies.',
        'explanation' => 'The container binds and resolves dependencies.',
        'difficulty' => 'medium',
        ...$overrides,
    ];
}

test('question banks index lists current users banks with counts and search', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $bank = QuestionBank::factory()->for($user)->create([
        'title' => 'Laravel bank',
    ]);
    Question::factory()->count(2)->for($bank)->create();
    QuestionBank::factory()->for($user)->create(['title' => 'PHP bank']);
    QuestionBank::factory()->for($otherUser)->create(['title' => 'Laravel secret']);
    $this->actingAs($user);

    $this->get(route('question-banks.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('question-banks/index')
            ->has('questionBanks.data', 2));

    $this->get(route('question-banks.index', ['search' => 'Laravel']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('questionBanks.data', 1)
            ->where('questionBanks.data.0.title', 'Laravel bank')
            ->where('questionBanks.data.0.questions_count', 2));
});

test('a question bank can be created and updated by its owner', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('question-banks.store'), questionBankPayload());

    $questionBank = QuestionBank::firstWhere('title', 'Laravel Fundamentals');

    expect($questionBank)->not->toBeNull();
    $response->assertRedirect(route('question-banks.show', $questionBank));

    $update = $this->put(route('question-banks.update', $questionBank), [
        'title' => 'Advanced Laravel',
        'description' => 'Deeper concepts',
    ]);

    $update->assertRedirect(route('question-banks.show', $questionBank));
    $this->assertDatabaseHas('question_banks', [
        'id' => $questionBank->id,
        'title' => 'Advanced Laravel',
    ]);
});

test('questions can be added updated and deleted by the bank owner', function () {
    $user = User::factory()->create();
    $questionBank = QuestionBank::factory()->for($user)->create();
    $this->actingAs($user);

    $this->post(
        route('question-banks.questions.store', $questionBank),
        questionPayload(),
    )->assertRedirect(route('question-banks.show', $questionBank));

    $question = Question::firstWhere('question', 'What is the service container?');

    expect($question)->not->toBeNull();
    expect($question->question_bank_id)->toBe($questionBank->id);
    expect($question->difficulty->value)->toBe('medium');

    $this->put(
        route('question-banks.questions.update', [$questionBank, $question]),
        questionPayload([
            'question' => 'What does the container do?',
            'difficulty' => 'hard',
        ]),
    )->assertRedirect(route('question-banks.show', $questionBank));

    $this->assertDatabaseHas('questions', [
        'id' => $question->id,
        'question' => 'What does the container do?',
        'difficulty' => 'hard',
    ]);

    $this->delete(route('question-banks.questions.destroy', [$questionBank, $question]))
        ->assertRedirect(route('question-banks.show', $questionBank));

    $this->assertSoftDeleted($question);
});

test('question bank and question validation reject invalid input', function () {
    $user = User::factory()->create();
    $questionBank = QuestionBank::factory()->for($user)->create();
    $this->actingAs($user);

    $this->post(route('question-banks.store'), questionBankPayload([
        'title' => '',
    ]))->assertInvalid('title');

    $this->post(
        route('question-banks.questions.store', $questionBank),
        questionPayload([
            'question' => '',
            'answer' => '',
            'difficulty' => 'extreme',
        ]),
    )->assertInvalid(['question', 'answer', 'difficulty']);

    $this->assertDatabaseCount('questions', 0);
});

test('another user cannot view modify or add questions to a question bank', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $questionBank = QuestionBank::factory()->for($owner)->create();
    $question = Question::factory()->for($questionBank)->create();
    $this->actingAs($otherUser);

    $this->get(route('question-banks.show', $questionBank))->assertForbidden();
    $this->put(route('question-banks.update', $questionBank), ['title' => 'Hacked'])->assertForbidden();
    $this->post(route('question-banks.questions.store', $questionBank), questionPayload())->assertForbidden();
    $this->put(route('question-banks.questions.update', [$questionBank, $question]), questionPayload())->assertForbidden();
    $this->delete(route('question-banks.questions.destroy', [$questionBank, $question]))->assertForbidden();
    $this->delete(route('question-banks.destroy', $questionBank))->assertForbidden();

    $this->assertDatabaseHas('question_banks', [
        'id' => $questionBank->id,
        'title' => $questionBank->title,
    ]);
    $this->assertDatabaseHas('questions', [
        'id' => $question->id,
        'question' => $question->question,
    ]);
});

test('deleting a question bank cascades and restoring it restores its questions', function () {
    $user = User::factory()->create();
    $questionBank = QuestionBank::factory()->for($user)->create();
    $question = Question::factory()->for($questionBank)->create();
    $this->actingAs($user)->from(route('question-banks.index'));

    $this->delete(route('question-banks.destroy', $questionBank))
        ->assertRedirect(route('question-banks.index'));

    $this->assertSoftDeleted($questionBank);
    $this->assertSoftDeleted($question);

    $undoUrl = session('inertia.flash_data.toast.action.url');

    $this->post($undoUrl)->assertRedirect(route('question-banks.index'));

    $this->assertNotSoftDeleted($questionBank);
    $this->assertNotSoftDeleted($question);
});

test('a deleted question can be restored', function () {
    $user = User::factory()->create();
    $questionBank = QuestionBank::factory()->for($user)->create();
    $question = Question::factory()->for($questionBank)->create();
    $this->actingAs($user);

    $this->delete(route('question-banks.questions.destroy', [$questionBank, $question]));

    $this->assertSoftDeleted($question);

    $this->post(route('restore', ['resource' => 'questions', 'id' => $question->id]))
        ->assertRedirect();

    $this->assertNotSoftDeleted($question);
});

test('guests cannot access question banks', function () {
    $this->get(route('question-banks.index'))->assertRedirect(route('login'));
});

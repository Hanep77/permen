<?php

use App\Models\Person;
use App\Models\PersonContact;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function personPayload(array $overrides = []): array
{
    return [
        'name' => 'Jane Doe',
        'relationship' => 'Friend',
        'email' => 'jane@example.com',
        'phone' => '+1 555 123 4567',
        'birthday' => '1990-05-15',
        'last_contacted_at' => '2026-12-01',
        'notes' => 'Met at university.',
        'contacts' => [
            ['label' => 'Instagram', 'value' => '@jane'],
            ['label' => 'LinkedIn', 'value' => 'https://linkedin.com/in/jane'],
        ],
        ...$overrides,
    ];
}

test('people index lists current users contacts with search and relationship filters', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $alice = Person::factory()->for($user)->create([
        'name' => 'Alice Smith',
        'relationship' => 'Friend',
    ]);
    PersonContact::factory()->for($alice)->create([
        'label' => 'Instagram',
        'value' => '@alice',
    ]);
    Person::factory()->for($user)->create([
        'name' => 'Bob Jones',
        'relationship' => 'Colleague',
    ]);
    Person::factory()->for($otherUser)->create([
        'name' => 'Alice Secret',
        'relationship' => 'Friend',
    ]);
    $this->actingAs($user);

    $this->get(route('people.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('people/index')
            ->has('people.data', 2)
            ->where('relationships', ['Colleague', 'Friend']));

    $this->get(route('people.index', ['search' => 'Alice']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('people.data', 1)
            ->where('people.data.0.name', 'Alice Smith'));

    $this->get(route('people.index', ['search' => '@alice']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('people.data', 1)
            ->where('people.data.0.name', 'Alice Smith'));

    $this->get(route('people.index', ['relationship' => 'Colleague']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('people.data', 1)
            ->where('people.data.0.name', 'Bob Jones'));
});

test('a person can be created and updated by its owner', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('people.store'), personPayload());

    $person = Person::firstWhere('name', 'Jane Doe');

    expect($person)->not->toBeNull();
    $response->assertRedirect(route('people.show', $person));
    $this->assertDatabaseHas('person_contacts', [
        'person_id' => $person->id,
        'label' => 'Instagram',
        'value' => '@jane',
    ]);

    $update = $this->put(route('people.update', $person), [
        'name' => 'Jane Smith',
        'relationship' => 'Mentor',
        'contacts' => [
            ['label' => 'Facebook', 'value' => 'https://facebook.com/jane'],
        ],
    ]);

    $update->assertRedirect(route('people.show', $person));
    $this->assertDatabaseHas('people', [
        'id' => $person->id,
        'name' => 'Jane Smith',
        'relationship' => 'Mentor',
    ]);
    $this->assertDatabaseMissing('person_contacts', [
        'person_id' => $person->id,
        'label' => 'Instagram',
    ]);
    $this->assertDatabaseHas('person_contacts', [
        'person_id' => $person->id,
        'label' => 'Facebook',
        'value' => 'https://facebook.com/jane',
    ]);

    $this->get(route('people.show', $person))
        ->assertInertia(fn (Assert $page) => $page
            ->component('people/show')
            ->has('person.contacts', 1)
            ->where('person.contacts.0.label', 'Facebook'));
});

test('person validation rejects invalid input', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->post(route('people.store'), personPayload([
        'name' => '',
        'email' => 'not-an-email',
        'birthday' => 'not-a-date',
    ]));

    $response->assertInvalid(['name', 'email', 'birthday']);
    $this->assertDatabaseCount('people', 0);
});

test('person contact validation rejects incomplete entries', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->post(route('people.store'), personPayload([
        'contacts' => [
            ['label' => 'Instagram', 'value' => ''],
        ],
    ]))->assertInvalid('contacts.0.value');

    $this->assertDatabaseCount('people', 0);
    $this->assertDatabaseCount('person_contacts', 0);
});

test('another user cannot view modify or delete a person', function () {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $person = Person::factory()->for($owner)->create();
    $this->actingAs($otherUser);

    $this->get(route('people.show', $person))->assertForbidden();
    $this->put(route('people.update', $person), ['name' => 'Hacked'])->assertForbidden();
    $this->delete(route('people.destroy', $person))->assertForbidden();

    $this->assertDatabaseHas('people', [
        'id' => $person->id,
        'name' => $person->name,
    ]);
});

test('deleting a person soft deletes it and undo restores it', function () {
    $user = User::factory()->create();
    $person = Person::factory()->for($user)->create();
    $this->actingAs($user)->from(route('people.index'));

    $this->delete(route('people.destroy', $person))
        ->assertRedirect(route('people.index'));

    $this->assertSoftDeleted($person);

    $undoUrl = session('inertia.flash_data.toast.action.url');

    $this->post($undoUrl)->assertRedirect(route('people.index'));

    $this->assertNotSoftDeleted($person);
});

test('guests cannot access people', function () {
    $this->get(route('people.index'))->assertRedirect(route('login'));
});

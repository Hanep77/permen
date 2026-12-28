<?php

use App\Http\Controllers\CalendarController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\GoalController;
use App\Http\Controllers\HabitCheckInController;
use App\Http\Controllers\HabitController;
use App\Http\Controllers\InboxController;
use App\Http\Controllers\InboxItemController;
use App\Http\Controllers\InboxReportStateController;
use App\Http\Controllers\JournalEntryController;
use App\Http\Controllers\LearningItemController;
use App\Http\Controllers\NoteController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OpportunityController;
use App\Http\Controllers\OptionsController;
use App\Http\Controllers\PersonController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\QuestionBankController;
use App\Http\Controllers\QuestionController;
use App\Http\Controllers\QuickAddTodoController;
use App\Http\Controllers\ResourceController;
use App\Http\Controllers\RestoreController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\ScheduleExceptionController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\TodoController;
use App\Http\Controllers\TransactionController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('calendar', CalendarController::class)->name('calendar.index');
    Route::get('inbox', InboxController::class)->name('inbox.index');
    Route::post('inbox/reports/state', InboxReportStateController::class)->name('inbox.reports.state');
    Route::resource('inbox/items', InboxItemController::class)
        ->names('inbox.items')
        ->parameters(['items' => 'inboxItem'])
        ->except(['index']);
    Route::post('inbox/items/{inboxItem}/process', [InboxItemController::class, 'process'])->name('inbox.items.process');
    Route::post('inbox/items/{inboxItem}/reopen', [InboxItemController::class, 'reopen'])->name('inbox.items.reopen');
    Route::post('inbox/items/{inboxItem}/convert', [InboxItemController::class, 'convert'])->name('inbox.items.convert');
    Route::get('search', SearchController::class)->name('search.index');
    Route::get('options', OptionsController::class)->name('options');
    Route::post('notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');
    Route::post('restore/{resource}/{id}', RestoreController::class)->whereNumber('id')->name('restore');

    Route::resource('goals', GoalController::class);
    Route::get('goals/{goal}/projects', [GoalController::class, 'projects'])->name('goals.projects');
    Route::get('goals/{goal}/opportunities', [GoalController::class, 'opportunities'])->name('goals.opportunities');
    Route::get('goals/{goal}/notes', [GoalController::class, 'notes'])->name('goals.notes');
    Route::get('goals/{goal}/resources', [GoalController::class, 'resources'])->name('goals.resources');
    Route::get('goals/{goal}/todos', [GoalController::class, 'todos'])->name('goals.todos');
    Route::get('goals/{goal}/learning-items', [GoalController::class, 'learningItems'])->name('goals.learning-items');

    Route::resource('projects', ProjectController::class);
    Route::get('projects/{project}/notes', [ProjectController::class, 'notes'])->name('projects.notes');
    Route::get('projects/{project}/resources', [ProjectController::class, 'resources'])->name('projects.resources');
    Route::get('projects/{project}/todos', [ProjectController::class, 'todos'])->name('projects.todos');

    Route::post('opportunities/{opportunity}/convert', [OpportunityController::class, 'convert'])->name('opportunities.convert');
    Route::resource('opportunities', OpportunityController::class);

    Route::get('todos/options', [TodoController::class, 'options'])->name('todos.options');
    Route::post('todos/quick', QuickAddTodoController::class)->name('todos.quick');
    Route::post('todos/bulk', [TodoController::class, 'bulkUpdate'])->name('todos.bulk');
    Route::post('todos/bulk-undo/{token}', [TodoController::class, 'bulkUndo'])->name('todos.bulk-undo');
    Route::resource('todos', TodoController::class);

    Route::post('notes/quick', [NoteController::class, 'quickCreate'])->name('notes.quick');
    Route::resource('notes', NoteController::class);
    Route::resource('resources', ResourceController::class);
    Route::resource('learning-items', LearningItemController::class)->names('learning-items');
    Route::get('learning-items/{learning_item}/notes', [LearningItemController::class, 'notes'])->name('learning-items.notes');
    Route::get('learning-items/{learning_item}/todos', [LearningItemController::class, 'todos'])->name('learning-items.todos');
    Route::get('learning-items/{learning_item}/resources', [LearningItemController::class, 'resources'])->name('learning-items.resources');

    Route::resource('schedules', ScheduleController::class);
    Route::post('schedules/{schedule}/exceptions', [ScheduleExceptionController::class, 'store'])->name('schedules.exceptions.store');
    Route::delete('schedules/{schedule}/exceptions/{exception}', [ScheduleExceptionController::class, 'destroy'])->name('schedules.exceptions.destroy');
    Route::resource('events', EventController::class);
    Route::resource('journal', JournalEntryController::class);
    Route::post('habits/{habit}/check-ins', HabitCheckInController::class)->name('habits.check-ins');
    Route::resource('habits', HabitController::class);

    Route::resource('question-banks', QuestionBankController::class)->names('question-banks');
    Route::resource('question-banks.questions', QuestionController::class)
        ->only(['store', 'update', 'destroy'])
        ->names('question-banks.questions');

    Route::resource('transactions', TransactionController::class);
    Route::resource('people', PersonController::class);
});

require __DIR__.'/settings.php';

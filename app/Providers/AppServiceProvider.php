<?php

namespace App\Providers;

use App\Actions\Inbox\GetInboxReportKeys;
use App\Models\Event;
use App\Models\Goal;
use App\Models\Habit;
use App\Models\HabitCheckIn;
use App\Models\InboxItem;
use App\Models\JournalEntry;
use App\Models\LearningItem;
use App\Models\Note;
use App\Models\Opportunity;
use App\Models\Person;
use App\Models\Project;
use App\Models\Question;
use App\Models\QuestionBank;
use App\Models\Resource;
use App\Models\Schedule;
use App\Models\Todo;
use App\Models\Transaction;
use App\Policies\EventPolicy;
use App\Policies\GoalPolicy;
use App\Policies\HabitPolicy;
use App\Policies\InboxItemPolicy;
use App\Policies\JournalEntryPolicy;
use App\Policies\LearningItemPolicy;
use App\Policies\NotePolicy;
use App\Policies\OpportunityPolicy;
use App\Policies\PersonPolicy;
use App\Policies\ProjectPolicy;
use App\Policies\QuestionBankPolicy;
use App\Policies\QuestionPolicy;
use App\Policies\ResourcePolicy;
use App\Policies\SchedulePolicy;
use App\Policies\TodoPolicy;
use App\Policies\TransactionPolicy;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event as EventFacade;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->registerPolicies();
        $this->registerInboxCacheInvalidation();
        $this->configureDefaults();
    }

    protected function registerInboxCacheInvalidation(): void
    {
        $reportAffectingModels = [
            Goal::class,
            Project::class,
            Todo::class,
            Habit::class,
            Event::class,
            Schedule::class,
            Transaction::class,
            Person::class,
            Opportunity::class,
        ];

        EventFacade::listen(
            ['eloquent.saved: *', 'eloquent.deleted: *', 'eloquent.restored: *'],
            function (string $_eventName, array $payload) use ($reportAffectingModels): void {
                $model = $payload[0] ?? null;

                if (! $model instanceof Model) {
                    return;
                }

                if ($model instanceof HabitCheckIn) {
                    $userId = Habit::withTrashed()->whereKey($model->habit_id)->value('user_id');
                } elseif (in_array($model::class, $reportAffectingModels, true)) {
                    $userId = $model->getAttribute('user_id');
                } else {
                    return;
                }

                if (is_numeric($userId)) {
                    GetInboxReportKeys::forgetFor((int) $userId);
                }
            },
        );
    }

    protected function registerPolicies(): void
    {
        Gate::policy(Goal::class, GoalPolicy::class);
        Gate::policy(Project::class, ProjectPolicy::class);
        Gate::policy(Opportunity::class, OpportunityPolicy::class);
        Gate::policy(Todo::class, TodoPolicy::class);
        Gate::policy(Note::class, NotePolicy::class);
        Gate::policy(Resource::class, ResourcePolicy::class);
        Gate::policy(LearningItem::class, LearningItemPolicy::class);
        Gate::policy(Schedule::class, SchedulePolicy::class);
        Gate::policy(Event::class, EventPolicy::class);
        Gate::policy(JournalEntry::class, JournalEntryPolicy::class);
        Gate::policy(Habit::class, HabitPolicy::class);
        Gate::policy(QuestionBank::class, QuestionBankPolicy::class);
        Gate::policy(Question::class, QuestionPolicy::class);
        Gate::policy(Transaction::class, TransactionPolicy::class);
        Gate::policy(Person::class, PersonPolicy::class);
        Gate::policy(InboxItem::class, InboxItemPolicy::class);
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}

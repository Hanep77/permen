'use client';

import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Briefcase,
    Calendar,
    CheckCircle2,
    CircleCheck,
    Clock,
    Flag,
    Folder,
    Target,
    TriangleAlert,
} from 'lucide-react';
import goals from '@/routes/goals';
import projects from '@/routes/projects';
import opportunities from '@/routes/opportunities';
import todos from '@/routes/todos';
import notes from '@/routes/notes';
import schedules from '@/routes/schedules';
import events from '@/routes/events';
import habits from '@/routes/habits';
import journal from '@/routes/journal';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QuickAddTodo } from '@/components/todos/quick-add-todo';
import { NewTodoButton } from '@/components/todos/todo-drawer';
import { NewGoalButton } from '@/components/goals/goal-drawer';
import { HabitCheckButton } from '@/components/habits/habit-check-button';
import {
    TodoList,
    TodoListItem,
    type TodoListTodo,
} from '@/components/todos/todo-list-item';
import {
    StatusBadge,
    statusVariants,
    type RelatedRef,
} from '@/components/crud';
import type { BreadcrumbItem } from '@/types/navigation';
import { dashboard } from '@/routes';

interface DashboardStats {
    active_goals: number;
    active_projects: number;
    open_todos: number;
    overdue_todos: number;
    due_today: number;
    open_opportunities: number;
}

interface DashboardProject {
    id: number;
    title: string;
    goal: RelatedRef | null;
    target_date: string | null;
    todos_count: number;
    completed_todos_count: number;
    progress: number | null;
}

interface DashboardGoal {
    id: number;
    title: string;
    target_date: string | null;
    projects_count: number;
    todos_count: number;
    completed_todos_count: number;
    progress: number | null;
}

interface PipelineStage {
    status: string;
    label: string;
    count: number;
}

interface DueOpportunity {
    id: number;
    title: string;
    status: string;
    priority: string;
    due_date: string;
}

interface RecentItem {
    type:
        | 'goal'
        | 'project'
        | 'todo'
        | 'note'
        | 'schedule'
        | 'event'
        | 'journal'
        | 'habit';
    id: number;
    title: string;
    updated_at: string | null;
}

interface DashboardHabit {
    id: number;
    title: string;
    frequency: string;
    checked_today: boolean;
    current_streak: number;
}

interface AgendaItem {
    type: 'event' | 'schedule';
    id: number;
    title: string;
    starts_at: string;
    all_day: boolean;
    location: string | null;
    meta: string | null;
}

interface Props {
    stats: DashboardStats;
    focusTodos: TodoListTodo[];
    upcomingTodos: TodoListTodo[];
    activeProjects: DashboardProject[];
    activeGoals: DashboardGoal[];
    opportunityPipeline: PipelineStage[];
    dueOpportunities: DueOpportunity[];
    todayHabits: DashboardHabit[];
    upcomingAgenda: AgendaItem[];
    recentItems: RecentItem[];
}

const recentLinks: Record<
    RecentItem['type'],
    { href: (id: number) => string; label: string }
> = {
    goal: { href: (id) => goals.show(id).url, label: 'Goal' },
    project: { href: (id) => projects.show(id).url, label: 'Project' },
    todo: { href: (id) => todos.show(id).url, label: 'Todo' },
    note: { href: (id) => notes.show(id).url, label: 'Note' },
    schedule: { href: (id) => schedules.show(id).url, label: 'Schedule' },
    event: { href: (id) => events.show(id).url, label: 'Event' },
    journal: { href: (id) => journal.show(id).url, label: 'Journal' },
    habit: { href: (id) => habits.show(id).url, label: 'Habit' },
};

function formatDate(value: string | null): string {
    if (!value) {
        return 'No date';
    }

    return new Date(value).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    });
}

function formatDateTime(value: string | null): string {
    if (!value) {
        return 'Just now';
    }

    return new Date(value).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

function ProgressBar({
    value,
    label,
}: {
    value: number | null;
    label: string;
}) {
    if (value === null) {
        return (
            <span className="text-body-small text-on-surface-variant">
                {label}
            </span>
        );
    }

    return (
        <div className="space-y-1">
            <div className="text-body-small text-on-surface-variant flex items-center justify-between">
                <span>{label}</span>
                <span>{value}%</span>
            </div>
            <div className="bg-surface-container-highest h-2 w-full overflow-hidden rounded-full">
                <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${value}%` }}
                />
            </div>
        </div>
    );
}

export default function Dashboard({
    stats,
    focusTodos,
    upcomingTodos,
    activeProjects,
    activeGoals,
    opportunityPipeline,
    dueOpportunities,
    todayHabits,
    upcomingAgenda,
    recentItems,
}: Props) {
    const page = usePage<{ auth: { user: { name: string } } }>();
    const userName = page.props.auth.user.name;
    const today = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    });

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Dashboard',
            href: dashboard().url,
        },
    ];

    (
        Dashboard as typeof Dashboard & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const statCards = [
        {
            label: 'Active goals',
            value: stats.active_goals,
            icon: Target,
            href: goals.index({ query: { status: 'active' } }).url,
            tone: 'text-secondary',
        },
        {
            label: 'Active projects',
            value: stats.active_projects,
            icon: Folder,
            href: projects.index({ query: { status: 'active' } }).url,
            tone: 'text-primary',
        },
        {
            label: 'Open todos',
            value: stats.open_todos,
            icon: CircleCheck,
            href: todos.index({ query: { scope: 'all' } }).url,
            tone: 'text-tertiary',
        },
        {
            label: 'Due today',
            value: stats.due_today,
            icon: Clock,
            href: todos.index({ query: { scope: 'all' } }).url,
            tone: 'text-tertiary',
        },
        {
            label: 'Overdue',
            value: stats.overdue_todos,
            icon: TriangleAlert,
            href: todos.index({ query: { scope: 'all' } }).url,
            tone:
                stats.overdue_todos > 0
                    ? 'text-error'
                    : 'text-on-surface-variant',
        },
        {
            label: 'Open opportunities',
            value: stats.open_opportunities,
            icon: Briefcase,
            href: opportunities.index({ query: { scope: 'all' } }).url,
            tone: 'text-secondary',
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="space-y-6">
                <section className="bg-primary-container text-on-primary-container rounded-lg px-6 py-8 sm:px-10">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div>
                            <p className="text-label-large text-on-primary-container/80">
                                {today}
                            </p>
                            <h1 className="text-headline-medium text-on-primary-container mt-1">
                                {userName === ''
                                    ? 'Welcome back'
                                    : `Welcome back, ${userName}`}
                            </h1>
                            <p className="text-body-medium text-on-primary-container/90 mt-1">
                                {stats.overdue_todos > 0
                                    ? `${stats.overdue_todos} overdue todo${stats.overdue_todos === 1 ? '' : 's'} need attention.`
                                    : 'You are on top of your tasks today.'}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <NewTodoButton variant="filled" label="New Todo" />
                            <NewGoalButton
                                variant="outlined"
                                label="New Goal"
                            />
                        </div>
                    </div>
                </section>

                <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {statCards.map((card) => (
                        <Link
                            key={card.label}
                            href={card.href}
                            className="group"
                        >
                            <Card
                                variant="filled"
                                className="h-full transition-transform group-hover:-translate-y-0.5"
                            >
                                <CardContent className="p-4 pt-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-body-small text-on-surface-variant">
                                            {card.label}
                                        </span>
                                        <card.icon
                                            className={`size-4 ${card.tone}`}
                                        />
                                    </div>
                                    <p className="text-headline-small text-on-surface mt-2">
                                        {card.value}
                                    </p>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </section>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle>Today &amp; overdue</CardTitle>
                                    <Link
                                        href={
                                            todos.index({
                                                query: { scope: 'all' },
                                            }).url
                                        }
                                        className="text-label-large text-primary inline-flex items-center gap-1 hover:underline"
                                    >
                                        All todos{' '}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-0">
                                <QuickAddTodo />
                                {focusTodos.length === 0 ? (
                                    <div className="bg-surface-container-low text-body-medium text-on-surface-variant flex items-center gap-3 rounded-md px-4 py-4">
                                        <CheckCircle2 className="text-primary size-5" />
                                        Nothing due today. You are all caught
                                        up.
                                    </div>
                                ) : (
                                    <TodoList>
                                        {focusTodos.map((todo) => (
                                            <TodoListItem
                                                key={todo.id}
                                                todo={todo}
                                            />
                                        ))}
                                    </TodoList>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle>Upcoming (next 7 days)</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {upcomingTodos.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No upcoming todos scheduled for this
                                        week.
                                    </p>
                                ) : (
                                    <TodoList>
                                        {upcomingTodos.map((todo) => (
                                            <TodoListItem
                                                key={todo.id}
                                                todo={todo}
                                            />
                                        ))}
                                    </TodoList>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle>Upcoming agenda</CardTitle>
                                    <div className="flex items-center gap-3">
                                        <Link
                                            href={events.index().url}
                                            className="text-label-large text-primary inline-flex items-center gap-1 hover:underline"
                                        >
                                            Events
                                        </Link>
                                        <Link
                                            href={schedules.index().url}
                                            className="text-label-large text-primary inline-flex items-center gap-1 hover:underline"
                                        >
                                            Schedules
                                        </Link>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {upcomingAgenda.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No events or schedules in the next 7
                                        days.
                                    </p>
                                ) : (
                                    <div className="divide-outline-variant divide-y">
                                        {upcomingAgenda.map((item) => (
                                            <Link
                                                key={`${item.type}-${item.id}-${item.starts_at}`}
                                                href={
                                                    item.type === 'event'
                                                        ? events.show(item.id)
                                                              .url
                                                        : schedules.show(
                                                              item.id,
                                                          ).url
                                                }
                                                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-80"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-body-medium text-on-surface truncate">
                                                        {item.title}
                                                    </p>
                                                    <p className="text-body-small text-on-surface-variant">
                                                        {item.type === 'event'
                                                            ? 'Event'
                                                            : 'Schedule'}
                                                        {item.meta
                                                            ? ` · ${item.meta}`
                                                            : ''}
                                                        {item.location
                                                            ? ` · ${item.location}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <span className="text-body-small text-on-surface-variant shrink-0">
                                                    {item.all_day
                                                        ? formatDate(
                                                              item.starts_at,
                                                          )
                                                        : new Date(
                                                              item.starts_at,
                                                          ).toLocaleString(
                                                              undefined,
                                                              {
                                                                  month: 'short',
                                                                  day: 'numeric',
                                                                  hour: 'numeric',
                                                                  minute: '2-digit',
                                                              },
                                                          )}
                                                </span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle>Active projects</CardTitle>
                                    <Link
                                        href={projects.index().url}
                                        className="text-label-large text-primary inline-flex items-center gap-1 hover:underline"
                                    >
                                        All projects{' '}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {activeProjects.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No active projects yet.
                                    </p>
                                ) : (
                                    <div className="divide-outline-variant divide-y">
                                        {activeProjects.map((project) => (
                                            <Link
                                                key={project.id}
                                                href={
                                                    projects.show(project.id)
                                                        .url
                                                }
                                                className="block space-y-2 py-3 first:pt-0 last:pb-0 hover:opacity-80"
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="text-body-large text-on-surface truncate">
                                                            {project.title}
                                                        </p>
                                                        <p className="text-body-small text-on-surface-variant">
                                                            {project.goal
                                                                ?.title ??
                                                                'Independent'}{' '}
                                                            · Target{' '}
                                                            {formatDate(
                                                                project.target_date,
                                                            )}
                                                        </p>
                                                    </div>
                                                    <Badge variant="outline">
                                                        {
                                                            project.completed_todos_count
                                                        }
                                                        /{project.todos_count}{' '}
                                                        todos
                                                    </Badge>
                                                </div>
                                                <ProgressBar
                                                    value={project.progress}
                                                    label={
                                                        project.progress ===
                                                        null
                                                            ? 'No todos yet'
                                                            : 'Progress'
                                                    }
                                                />
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle>Active goals</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {activeGoals.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No active goals yet.
                                    </p>
                                ) : (
                                    <div className="divide-outline-variant divide-y">
                                        {activeGoals.map((goal) => (
                                            <Link
                                                key={goal.id}
                                                href={goals.show(goal.id).url}
                                                className="block space-y-2 py-3 first:pt-0 last:pb-0 hover:opacity-80"
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <p className="text-body-large text-on-surface truncate">
                                                        {goal.title}
                                                    </p>
                                                    <span className="text-body-small text-on-surface-variant shrink-0">
                                                        {formatDate(
                                                            goal.target_date,
                                                        )}
                                                    </span>
                                                </div>
                                                <ProgressBar
                                                    value={goal.progress}
                                                    label={
                                                        goal.progress === null
                                                            ? 'No todos yet'
                                                            : `${goal.projects_count} projects · ${goal.completed_todos_count}/${goal.todos_count} todos`
                                                    }
                                                />
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle>Today's habits</CardTitle>
                                    <Link
                                        href={habits.index().url}
                                        className="text-label-large text-primary inline-flex items-center gap-1 hover:underline"
                                    >
                                        All habits{' '}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {todayHabits.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No active habits yet.
                                    </p>
                                ) : (
                                    <div className="divide-outline-variant divide-y">
                                        {todayHabits.map((habit) => (
                                            <div
                                                key={habit.id}
                                                className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                                            >
                                                <HabitCheckButton
                                                    habitId={habit.id}
                                                    checked={
                                                        habit.checked_today
                                                    }
                                                    size="sm"
                                                />
                                                <Link
                                                    href={
                                                        habits.show(habit.id)
                                                            .url
                                                    }
                                                    className="min-w-0 flex-1 hover:opacity-80"
                                                >
                                                    <p className="text-body-medium text-on-surface truncate">
                                                        {habit.title}
                                                    </p>
                                                    <p className="text-body-small text-on-surface-variant">
                                                        {habit.frequency} ·
                                                        streak{' '}
                                                        {habit.current_streak}
                                                    </p>
                                                </Link>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle>Opportunity pipeline</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <div className="grid grid-cols-2 gap-2">
                                    {opportunityPipeline.map((stage) => (
                                        <Link
                                            key={stage.status}
                                            href={
                                                opportunities.index({
                                                    query: {
                                                        status: stage.status,
                                                        scope: 'all',
                                                    },
                                                }).url
                                            }
                                            className="bg-surface-container-low hover:bg-surface-container-high rounded-md px-3 py-2 transition-colors"
                                        >
                                            <p className="text-body-small text-on-surface-variant">
                                                {stage.label}
                                            </p>
                                            <p className="text-title-medium text-on-surface">
                                                {stage.count}
                                            </p>
                                        </Link>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle>Opportunities due soon</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {dueOpportunities.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No open opportunities due this week.
                                    </p>
                                ) : (
                                    <div className="divide-outline-variant divide-y">
                                        {dueOpportunities.map((opportunity) => {
                                            const overdue =
                                                new Date(opportunity.due_date) <
                                                new Date();

                                            return (
                                                <Link
                                                    key={opportunity.id}
                                                    href={
                                                        opportunities.show(
                                                            opportunity.id,
                                                        ).url
                                                    }
                                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-80"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-body-medium text-on-surface truncate">
                                                            {opportunity.title}
                                                        </p>
                                                        <div className="mt-1 flex items-center gap-2">
                                                            <StatusBadge
                                                                value={
                                                                    opportunity.status
                                                                }
                                                                variants={
                                                                    statusVariants.opportunity
                                                                }
                                                            />
                                                            {opportunity.priority ===
                                                            'high' ? (
                                                                <span className="text-body-small text-error inline-flex items-center gap-1">
                                                                    <Flag className="size-3" />{' '}
                                                                    High
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`text-body-small shrink-0 ${
                                                            overdue
                                                                ? 'text-error font-medium'
                                                                : 'text-on-surface-variant'
                                                        }`}
                                                    >
                                                        <Calendar className="mr-1 inline size-3" />
                                                        {formatDate(
                                                            opportunity.due_date,
                                                        )}
                                                    </span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle>Recently updated</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {recentItems.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        Your recent activity will show up here.
                                    </p>
                                ) : (
                                    <div className="divide-outline-variant divide-y">
                                        {recentItems.map((item) => {
                                            const link = recentLinks[item.type];

                                            return (
                                                <Link
                                                    key={`${item.type}-${item.id}`}
                                                    href={link.href(item.id)}
                                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-80"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-body-medium text-on-surface truncate">
                                                            {item.title}
                                                        </p>
                                                        <p className="text-body-small text-on-surface-variant">
                                                            {link.label}
                                                        </p>
                                                    </div>
                                                    <span className="text-body-small text-on-surface-variant shrink-0">
                                                        {formatDateTime(
                                                            item.updated_at,
                                                        )}
                                                    </span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

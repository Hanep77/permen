'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import habits from '@/routes/habits';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    CrudFilterBar,
    CrudIndexLayout,
    CrudList,
    CrudListItem,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    StatusBadge,
    formatLabel,
    habitFrequencyOptions,
    habitStatusOptions,
    statusVariants,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { HabitDrawer } from '@/components/habits/habit-drawer';
import { HabitCheckButton } from '@/components/habits/habit-check-button';
import { formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Habit {
    id: number;
    title: string;
    description: string | null;
    frequency: string;
    status: string;
    start_date: string;
    checked_today: boolean;
    is_started: boolean;
    current_streak: number;
    longest_streak: number;
    check_ins_this_week: number;
}

interface Filters {
    search?: string;
    status?: string;
    frequency?: string;
}

export default function HabitsIndex({
    habits: habitsData,
    filters,
}: {
    habits: Paginated<Habit>;
    filters: Filters;
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        habits.index().url,
        {
            search: filters.search || '',
            status: filters.status || '',
            frequency: filters.frequency || '',
        },
        'permen:habits:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Habits', href: habits.index().url },
    ];

    (
        HabitsIndex as typeof HabitsIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Habits"
            description="Build consistency and track your daily and weekly habits"
            createHref={habits.create().url}
            createLabel="New Habit"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Habit
                </Button>
            }
            emptyTitle="No habits yet"
            emptyDescription="Create your first habit to start building streaks."
            emptyActionLabel="Create Habit"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <HabitDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={habitsData.data.length === 0}
            paginationLinks={habitsData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search habits..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.status,
                            onChange: (value) => update('status', value),
                            options: habitStatusOptions,
                            placeholder: 'Status',
                            widthClassName: 'w-[160px]',
                        },
                        {
                            value: values.frequency,
                            onChange: (value) => update('frequency', value),
                            options: habitFrequencyOptions,
                            placeholder: 'Frequency',
                            widthClassName: 'w-[170px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {habitsData.data.map((habit) => (
                    <CrudListItem
                        key={habit.id}
                        rowHref={habits.show(habit.id).url}
                    >
                        <div className="flex items-start gap-3">
                            {habit.is_started ? (
                                <HabitCheckButton
                                    habitId={habit.id}
                                    checked={habit.checked_today}
                                    size="sm"
                                    className="mt-0.5"
                                />
                            ) : null}
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={habits.show(habit.id).url}
                                        className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        <ItemTitle>{habit.title}</ItemTitle>
                                    </Link>
                                    <StatusBadge
                                        value={habit.status}
                                        variants={statusVariants.habit}
                                    />
                                    <Badge variant="outline">
                                        {formatLabel(habit.frequency)}
                                    </Badge>
                                    {!habit.is_started ? (
                                        <Badge variant="secondary">
                                            Starts{' '}
                                            {formatDateOnlyValue(
                                                habit.start_date,
                                            )}
                                        </Badge>
                                    ) : null}
                                </div>
                                {habit.description ? (
                                    <ItemDescription>
                                        {stripMarkdown(habit.description)}
                                    </ItemDescription>
                                ) : null}
                                <ItemMeta>
                                    <span>Streak: {habit.current_streak}</span>
                                    <span>Best: {habit.longest_streak}</span>
                                    <span>
                                        This week: {habit.check_ins_this_week}
                                    </span>
                                </ItemMeta>
                            </div>
                        </div>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

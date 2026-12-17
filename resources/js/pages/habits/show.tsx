'use client';

import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Calendar, Edit, Flame, Repeat, Trash2, Trophy } from 'lucide-react';
import habits from '@/routes/habits';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { StatusBadge, formatLabel, statusVariants } from '@/components/crud';
import { HabitCheckButton } from '@/components/habits/habit-check-button';
import { cn, formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    today: string;
    habit: {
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
        total_check_ins: number;
        check_in_dates: string[];
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

function buildRecentDates(today: string, count: number): string[] {
    const dates: string[] = [];
    const [year, month, day] = today.split('-').map(Number);
    const base = new Date(year, (month ?? 1) - 1, day ?? 1, 12);

    for (let index = 0; index < count; index++) {
        const date = new Date(base);
        date.setDate(base.getDate() - index);
        const dateMonth = String(date.getMonth() + 1).padStart(2, '0');
        const dateDay = String(date.getDate()).padStart(2, '0');
        dates.push(`${date.getFullYear()}-${dateMonth}-${dateDay}`);
    }

    return dates;
}

export default function HabitsShow({ habit, today }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [checkedDates, setCheckedDates] = useState<Set<string>>(
        () => new Set(habit.check_in_dates),
    );
    const [pendingDate, setPendingDate] = useState<string | null>(null);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    useEffect(() => {
        setCheckedDates(new Set(habit.check_in_dates));
    }, [habit.check_in_dates]);

    const recentDates = useMemo(() => buildRecentDates(today, 35), [today]);
    const todayString = today;
    const startDate = habit.start_date.slice(0, 10);

    const toggleDate = (date: string) => {
        if (pendingDate !== null) {
            return;
        }

        const previous = new Set(checkedDates);
        const next = new Set(checkedDates);

        if (next.has(date)) {
            next.delete(date);
        } else {
            next.add(date);
        }

        setCheckedDates(next);
        setPendingDate(date);

        router.post(
            habits.checkIns(habit.id).url,
            { date },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => setCheckedDates(previous),
                onFinish: () => setPendingDate(null),
            },
        );
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Habits', href: habits.index().url },
        { title: habit.title, href: habits.show(habit.id).url },
    ];

    (
        HabitsShow as typeof HabitsShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const stats = [
        {
            label: 'Current streak',
            value: habit.current_streak,
            icon: Flame,
        },
        {
            label: 'Longest streak',
            value: habit.longest_streak,
            icon: Trophy,
        },
        {
            label: 'This week',
            value: habit.check_ins_this_week,
            icon: Calendar,
        },
        {
            label: 'Total check-ins',
            value: habit.total_check_ins,
            icon: Repeat,
        },
    ];

    return (
        <>
            <Head title={habit.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-headline-small text-on-surface">
                                {habit.title}
                            </h1>
                            <StatusBadge
                                value={habit.status}
                                variants={statusVariants.habit}
                            />
                            <Badge variant="outline">
                                {formatLabel(habit.frequency)}
                            </Badge>
                        </div>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Started {formatDateOnlyValue(habit.start_date)} ·
                            Created by {habit.user.name}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={habits.edit(habit.id).url}
                        >
                            <Edit className="size-4" />
                            Edit
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setShowDeleteDialog(true)}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Description</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {habit.description ? (
                                    <MarkdownContent
                                        content={habit.description}
                                    />
                                ) : (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No description provided.
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Check-in history</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
                                    {recentDates.map((date) => {
                                        const checked = checkedDates.has(date);
                                        const disabled =
                                            date > todayString ||
                                            date < startDate;
                                        const parsed = new Date(
                                            `${date}T00:00:00`,
                                        );

                                        return (
                                            <button
                                                key={date}
                                                type="button"
                                                disabled={
                                                    disabled ||
                                                    pendingDate !== null
                                                }
                                                onClick={() => toggleDate(date)}
                                                aria-pressed={checked}
                                                title={date}
                                                className={cn(
                                                    'flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-35',
                                                    checked
                                                        ? 'border-primary bg-primary text-on-primary'
                                                        : 'border-outline-variant hover:bg-on-surface/5 text-on-surface-variant',
                                                )}
                                            >
                                                <span>
                                                    {parsed.toLocaleDateString(
                                                        undefined,
                                                        {
                                                            weekday: 'short',
                                                        },
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium">
                                                    {parsed.getDate()}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Today</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {habit.is_started ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-body-medium text-on-surface">
                                                {habit.checked_today
                                                    ? 'Checked in today'
                                                    : 'Not checked in yet'}
                                            </p>
                                            <p className="text-body-small text-on-surface-variant">
                                                {formatDateOnlyValue(today, {
                                                    weekday: 'long',
                                                    month: 'short',
                                                    day: 'numeric',
                                                })}
                                            </p>
                                        </div>
                                        <HabitCheckButton
                                            habitId={habit.id}
                                            checked={habit.checked_today}
                                            size="md"
                                        />
                                    </div>
                                ) : (
                                    <p className="text-body-medium text-on-surface-variant">
                                        This habit starts on{' '}
                                        {formatDateOnlyValue(habit.start_date)}.
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        <div className="grid grid-cols-2 gap-3">
                            {stats.map((stat) => (
                                <Card key={stat.label} variant="filled">
                                    <CardContent className="p-4 pt-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-body-small text-on-surface-variant">
                                                {stat.label}
                                            </span>
                                            <stat.icon className="text-primary size-4" />
                                        </div>
                                        <p className="text-headline-small text-on-surface mt-2">
                                            {stat.value}
                                        </p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </div>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() => destroy(habits.destroy(habit.id).url)}
                    title="Delete Habit"
                    description="Are you sure you want to delete this habit? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

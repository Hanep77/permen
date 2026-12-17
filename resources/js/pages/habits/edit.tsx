'use client';

import { Head } from '@inertiajs/react';
import habits from '@/routes/habits';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HabitForm, type HabitRecord } from '@/components/habits/habit-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function HabitsEdit({ habit }: { habit: HabitRecord }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Habits', href: habits.index().url },
        { title: habit.title, href: habits.show(habit.id).url },
        { title: 'Edit', href: habits.edit(habit.id).url },
    ];

    (
        HabitsEdit as typeof HabitsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${habit.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Habit
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your habit details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Habit Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <HabitForm
                            mode="edit"
                            habit={habit}
                            cancelHref={habits.show(habit.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

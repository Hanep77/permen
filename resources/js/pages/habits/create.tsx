'use client';

import { Head } from '@inertiajs/react';
import habits from '@/routes/habits';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HabitForm } from '@/components/habits/habit-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function HabitsCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Habits', href: habits.index().url },
        { title: 'Create', href: habits.create().url },
    ];

    (
        HabitsCreate as typeof HabitsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Habit" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Habit
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Start tracking a new habit
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Habit Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <HabitForm
                            mode="create"
                            cancelHref={habits.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

'use client';

import { Head } from '@inertiajs/react';
import goals from '@/routes/goals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GoalForm, type GoalRecord } from '@/components/goals/goal-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function GoalsEdit({ goal }: { goal: GoalRecord }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Goals', href: goals.index().url },
        { title: goal.title, href: goals.show(goal.id).url },
        { title: 'Edit', href: goals.edit(goal.id).url },
    ];

    (
        GoalsEdit as typeof GoalsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${goal.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Goal
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your goal details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Goal Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <GoalForm
                            mode="edit"
                            goal={goal}
                            cancelHref={goals.show(goal.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

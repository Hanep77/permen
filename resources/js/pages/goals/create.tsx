'use client';

import { Head } from '@inertiajs/react';
import goals from '@/routes/goals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GoalForm } from '@/components/goals/goal-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function GoalsCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Goals', href: goals.index().url },
        { title: 'Create', href: goals.create().url },
    ];

    (
        GoalsCreate as typeof GoalsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Goal" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Goal
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Define a new long-term objective
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Goal Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <GoalForm
                            mode="create"
                            cancelHref={goals.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

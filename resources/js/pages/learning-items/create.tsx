'use client';

import { Head } from '@inertiajs/react';
import learningItems from '@/routes/learning-items';
import goals from '@/routes/goals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LearningItemForm } from '@/components/learning-items/learning-item-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    preset: {
        goal: LookupOption | null;
    };
    goals: LookupOption[];
}

export default function LearningItemsCreate({
    preset,
    goals: goalsList,
}: Props) {
    const presetGoal = preset.goal;
    const backHref = presetGoal
        ? goals.show(presetGoal.id).url
        : learningItems.index().url;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        presetGoal
            ? { title: presetGoal.title, href: goals.show(presetGoal.id).url }
            : { title: 'Learning Items', href: learningItems.index().url },
        { title: 'Create', href: learningItems.create().url },
    ];

    (
        LearningItemsCreate as typeof LearningItemsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Learning Item" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Learning Item
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Track something new you&apos;re learning
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Learning Item Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <LearningItemForm
                            mode="create"
                            presetGoal={presetGoal}
                            goals={goalsList}
                            cancelHref={backHref}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

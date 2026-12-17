'use client';

import { Head } from '@inertiajs/react';
import learningItems from '@/routes/learning-items';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    LearningItemForm,
    type LearningItemRecord,
} from '@/components/learning-items/learning-item-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

export default function LearningItemsEdit({
    learningItem,
    goals,
}: {
    learningItem: LearningItemRecord;
    goals: LookupOption[];
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Learning Items', href: learningItems.index().url },
        {
            title: learningItem.title,
            href: learningItems.show(learningItem.id).url,
        },
        { title: 'Edit', href: learningItems.edit(learningItem.id).url },
    ];

    (
        LearningItemsEdit as typeof LearningItemsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${learningItem.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Learning Item
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your learning item
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Learning Item Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <LearningItemForm
                            mode="edit"
                            learningItem={learningItem}
                            goals={goals}
                            cancelHref={learningItems.show(learningItem.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

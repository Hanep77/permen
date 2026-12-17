'use client';

import { Head } from '@inertiajs/react';
import resources from '@/routes/resources';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ResourceForm,
    type ResourceRecord,
} from '@/components/resources/resource-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

export default function ResourcesEdit({
    resource,
    projects,
    goals,
    learningItems,
}: {
    resource: ResourceRecord;
    projects: LookupOption[];
    goals: LookupOption[];
    learningItems: LookupOption[];
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Resources', href: resources.index().url },
        { title: resource.title, href: resources.show(resource.id).url },
        { title: 'Edit', href: resources.edit(resource.id).url },
    ];

    (
        ResourcesEdit as typeof ResourcesEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${resource.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Resource
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your resource
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Resource Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResourceForm
                            mode="edit"
                            resource={resource}
                            projects={projects}
                            goals={goals}
                            learningItems={learningItems}
                            cancelHref={resources.show(resource.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

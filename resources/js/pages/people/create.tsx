'use client';

import { Head } from '@inertiajs/react';
import people from '@/routes/people';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PersonForm } from '@/components/people/person-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function PeopleCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'People', href: people.index().url },
        { title: 'Create', href: people.create().url },
    ];

    (
        PeopleCreate as typeof PeopleCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Person" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Add Person
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Add someone new to your directory
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Person Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <PersonForm
                            mode="create"
                            cancelHref={people.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

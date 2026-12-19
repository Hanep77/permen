'use client';

import { Head } from '@inertiajs/react';
import people from '@/routes/people';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PersonForm, type PersonRecord } from '@/components/people/person-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function PeopleEdit({ person }: { person: PersonRecord }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'People', href: people.index().url },
        { title: person.name, href: people.show(person.id).url },
        { title: 'Edit', href: people.edit(person.id).url },
    ];

    (
        PeopleEdit as typeof PeopleEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${person.name}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Person
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update this person's details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Person Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <PersonForm
                            mode="edit"
                            person={person}
                            cancelHref={people.show(person.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

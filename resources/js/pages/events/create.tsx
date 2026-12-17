'use client';

import { Head } from '@inertiajs/react';
import events from '@/routes/events';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EventForm } from '@/components/events/event-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function EventsCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Events', href: events.index().url },
        { title: 'Create', href: events.create().url },
    ];

    (
        EventsCreate as typeof EventsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Event" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Event
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Add a dated event with time and location
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Event Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <EventForm
                            mode="create"
                            cancelHref={events.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

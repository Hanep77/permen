'use client';

import { Head } from '@inertiajs/react';
import events from '@/routes/events';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EventForm, type EventRecord } from '@/components/events/event-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function EventsEdit({ event }: { event: EventRecord }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Events', href: events.index().url },
        { title: event.title, href: events.show(event.id).url },
        { title: 'Edit', href: events.edit(event.id).url },
    ];

    (
        EventsEdit as typeof EventsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${event.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Event
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your event details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Event Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <EventForm
                            mode="edit"
                            event={event}
                            cancelHref={events.show(event.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

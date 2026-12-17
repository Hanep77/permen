'use client';

import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Calendar, Clock, Edit, Globe, MapPin, Trash2 } from 'lucide-react';
import events from '@/routes/events';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    event: {
        id: number;
        title: string;
        description: string | null;
        location: string | null;
        url: string | null;
        starts_at: string;
        ends_at: string | null;
        all_day: boolean;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function EventsShow({ event }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Events', href: events.index().url },
        { title: event.title, href: events.show(event.id).url },
    ];

    (
        EventsShow as typeof EventsShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={event.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-headline-small text-on-surface">
                            {event.title}
                        </h1>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Created by {event.user.name} ·{' '}
                            {new Date(event.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {event.url ? (
                            <Button
                                variant="tonal"
                                as={Link}
                                href={event.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <Globe className="size-4" />
                                Open Link
                            </Button>
                        ) : null}
                        <Button
                            variant="outline"
                            as={Link}
                            href={events.edit(event.id).url}
                        >
                            <Edit className="size-4" />
                            Edit
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setShowDeleteDialog(true)}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Description</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {event.description ? (
                                    <MarkdownContent
                                        content={event.description}
                                    />
                                ) : (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No description provided.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Starts
                                    </span>
                                    <span className="text-right text-sm font-medium">
                                        <Calendar className="mr-1 inline size-4" />
                                        {formatDateTimeValue(
                                            event.starts_at,
                                            event.all_day,
                                        )}
                                    </span>
                                </div>
                                {event.ends_at ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-on-surface-variant text-sm">
                                            Ends
                                        </span>
                                        <span className="text-right text-sm font-medium">
                                            <Clock className="mr-1 inline size-4" />
                                            {formatDateTimeValue(
                                                event.ends_at,
                                                event.all_day,
                                            )}
                                        </span>
                                    </div>
                                ) : null}
                                {event.location ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-on-surface-variant text-sm">
                                            Location
                                        </span>
                                        <span className="text-right text-sm font-medium">
                                            <MapPin className="mr-1 inline size-4" />
                                            {event.location}
                                        </span>
                                    </div>
                                ) : null}
                                {event.url ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-on-surface-variant text-sm">
                                            Link
                                        </span>
                                        <a
                                            href={event.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary inline-flex items-center gap-1 text-sm font-medium hover:underline"
                                        >
                                            <Globe className="size-4" />
                                            Open event link
                                        </a>
                                    </div>
                                ) : null}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() => destroy(events.destroy(event.id).url)}
                    title="Delete Event"
                    description="Are you sure you want to delete this event? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

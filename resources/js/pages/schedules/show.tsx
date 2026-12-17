'use client';

import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Calendar, Clock, Edit, MapPin, Repeat, Trash2 } from 'lucide-react';
import schedules from '@/routes/schedules';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { formatLabel } from '@/components/crud';
import { formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    schedule: {
        id: number;
        title: string;
        description: string | null;
        location: string | null;
        starts_at: string;
        ends_at: string | null;
        all_day: boolean;
        recurrence: string;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function SchedulesShow({ schedule }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Schedules', href: schedules.index().url },
        { title: schedule.title, href: schedules.show(schedule.id).url },
    ];

    (
        SchedulesShow as typeof SchedulesShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={schedule.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-headline-small text-on-surface">
                            {schedule.title}
                        </h1>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Created by {schedule.user.name} ·{' '}
                            {new Date(schedule.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={schedules.edit(schedule.id).url}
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
                                {schedule.description ? (
                                    <MarkdownContent
                                        content={schedule.description}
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
                                            schedule.starts_at,
                                            schedule.all_day,
                                        )}
                                    </span>
                                </div>
                                {schedule.ends_at ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-on-surface-variant text-sm">
                                            Ends
                                        </span>
                                        <span className="text-right text-sm font-medium">
                                            <Clock className="mr-1 inline size-4" />
                                            {formatDateTimeValue(
                                                schedule.ends_at,
                                                schedule.all_day,
                                            )}
                                        </span>
                                    </div>
                                ) : null}
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Recurrence
                                    </span>
                                    <Badge variant="outline">
                                        <Repeat className="size-3.5" />
                                        {schedule.recurrence === 'none'
                                            ? 'Does not repeat'
                                            : formatLabel(schedule.recurrence)}
                                    </Badge>
                                </div>
                                {schedule.location ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-on-surface-variant text-sm">
                                            Location
                                        </span>
                                        <span className="text-right text-sm font-medium">
                                            <MapPin className="mr-1 inline size-4" />
                                            {schedule.location}
                                        </span>
                                    </div>
                                ) : null}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() =>
                        destroy(schedules.destroy(schedule.id).url)
                    }
                    title="Delete Schedule"
                    description="Are you sure you want to delete this schedule? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

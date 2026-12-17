'use client';

import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Calendar,
    Clock,
    Edit,
    MapPin,
    Plus,
    Repeat,
    Trash2,
} from 'lucide-react';
import schedules from '@/routes/schedules';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { formatDateOnlyValue, formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    recurrenceSummary: string;
    schedule: {
        id: number;
        title: string;
        description: string | null;
        location: string | null;
        starts_at: string;
        ends_at: string | null;
        all_day: boolean;
        recurrence: string;
        recurrence_interval: number | null;
        recurrence_days: number[] | null;
        recurrence_month_day: number | null;
        recurrence_ends_at: string | null;
        exceptions: Array<{ id: number; date: string }>;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function SchedulesShow({ schedule, recurrenceSummary }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });
    const {
        data: exceptionData,
        setData: setExceptionData,
        post: postException,
        processing: addingException,
        errors: exceptionErrors,
        reset: resetException,
    } = useForm({ date: '' });

    const addException = (event: React.FormEvent) => {
        event.preventDefault();

        postException(schedules.exceptions.store(schedule.id).url, {
            preserveScroll: true,
            onSuccess: () => resetException('date'),
        });
    };

    const removeException = (exceptionId: number) => {
        router.delete(
            schedules.exceptions.destroy([schedule.id, exceptionId]).url,
            { preserveScroll: true },
        );
    };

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

                        {schedule.recurrence !== 'none' ? (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Exceptions</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {schedule.exceptions.length === 0 ? (
                                        <p className="text-body-medium text-on-surface-variant">
                                            No skipped dates.
                                        </p>
                                    ) : (
                                        <div className="divide-outline-variant divide-y">
                                            {schedule.exceptions.map(
                                                (exception) => (
                                                    <div
                                                        key={exception.id}
                                                        className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                                                    >
                                                        <span className="text-body-medium text-on-surface">
                                                            {formatDateOnlyValue(
                                                                exception.date,
                                                                {
                                                                    weekday:
                                                                        'short',
                                                                    year: 'numeric',
                                                                    month: 'short',
                                                                    day: 'numeric',
                                                                },
                                                            )}
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() =>
                                                                removeException(
                                                                    exception.id,
                                                                )
                                                            }
                                                            aria-label={`Remove exception ${exception.date}`}
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </Button>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    )}

                                    <form
                                        onSubmit={addException}
                                        className="border-outline-variant flex flex-wrap items-start gap-2 border-t pt-4"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <Input
                                                label="Skip date"
                                                type="date"
                                                value={exceptionData.date}
                                                min={schedule.starts_at.slice(
                                                    0,
                                                    10,
                                                )}
                                                max={
                                                    schedule.recurrence_ends_at
                                                        ? schedule.recurrence_ends_at.slice(
                                                              0,
                                                              10,
                                                          )
                                                        : undefined
                                                }
                                                onChange={(event) =>
                                                    setExceptionData(
                                                        'date',
                                                        event.target.value,
                                                    )
                                                }
                                                error={exceptionErrors.date}
                                                required
                                            />
                                        </div>
                                        <Button
                                            type="submit"
                                            variant="outlined"
                                            className="mt-6"
                                            disabled={addingException}
                                        >
                                            <Plus className="size-4" />
                                            {addingException
                                                ? 'Adding...'
                                                : 'Add exception'}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        ) : null}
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
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-on-surface-variant shrink-0 text-sm">
                                        Recurrence
                                    </span>
                                    <span className="text-right text-sm font-medium">
                                        <Repeat className="mr-1 inline size-4" />
                                        {recurrenceSummary}
                                    </span>
                                </div>
                                {schedule.recurrence_ends_at ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-on-surface-variant text-sm">
                                            Repeat until
                                        </span>
                                        <span className="text-right text-sm font-medium">
                                            {formatDateOnlyValue(
                                                schedule.recurrence_ends_at,
                                            )}
                                        </span>
                                    </div>
                                ) : null}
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

'use client';

import { Head } from '@inertiajs/react';
import schedules from '@/routes/schedules';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ScheduleForm,
    type ScheduleRecord,
} from '@/components/schedules/schedule-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function SchedulesEdit({
    schedule,
}: {
    schedule: ScheduleRecord;
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Schedules', href: schedules.index().url },
        { title: schedule.title, href: schedules.show(schedule.id).url },
        { title: 'Edit', href: schedules.edit(schedule.id).url },
    ];

    (
        SchedulesEdit as typeof SchedulesEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${schedule.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Schedule
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your schedule details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Schedule Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScheduleForm
                            mode="edit"
                            schedule={schedule}
                            cancelHref={schedules.show(schedule.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

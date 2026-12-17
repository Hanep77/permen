'use client';

import { Head } from '@inertiajs/react';
import schedules from '@/routes/schedules';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScheduleForm } from '@/components/schedules/schedule-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function SchedulesCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Schedules', href: schedules.index().url },
        { title: 'Create', href: schedules.create().url },
    ];

    (
        SchedulesCreate as typeof SchedulesCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Schedule" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Schedule
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Block out time for a routine or appointment
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Schedule Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScheduleForm
                            mode="create"
                            cancelHref={schedules.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

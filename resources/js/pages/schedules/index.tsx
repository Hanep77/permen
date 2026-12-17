'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Calendar, MapPin, Plus, Repeat } from 'lucide-react';
import schedules from '@/routes/schedules';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    CrudFilterBar,
    CrudIndexLayout,
    CrudList,
    CrudListItem,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    formatLabel,
    scheduleRecurrenceOptions,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { ScheduleDrawer } from '@/components/schedules/schedule-drawer';
import { formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Schedule {
    id: number;
    title: string;
    description: string | null;
    location: string | null;
    starts_at: string;
    ends_at: string | null;
    all_day: boolean;
    recurrence: string;
}

interface Filters {
    search?: string;
    recurrence?: string;
}

export default function SchedulesIndex({
    schedules: schedulesData,
    filters,
}: {
    schedules: Paginated<Schedule>;
    filters: Filters;
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        schedules.index().url,
        {
            search: filters.search || '',
            recurrence: filters.recurrence || '',
        },
        'permen:schedules:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Schedules', href: schedules.index().url },
    ];

    (
        SchedulesIndex as typeof SchedulesIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Schedules"
            description="Plan recurring time blocks and routines"
            createHref={schedules.create().url}
            createLabel="New Schedule"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Schedule
                </Button>
            }
            emptyTitle="No schedules yet"
            emptyDescription="Create a schedule to block out time for what matters."
            emptyActionLabel="Create Schedule"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <ScheduleDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={schedulesData.data.length === 0}
            paginationLinks={schedulesData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search schedules..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.recurrence,
                            onChange: (value) => update('recurrence', value),
                            options: scheduleRecurrenceOptions,
                            placeholder: 'Recurrence',
                            widthClassName: 'w-[180px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {schedulesData.data.map((schedule) => (
                    <CrudListItem
                        key={schedule.id}
                        rowHref={schedules.show(schedule.id).url}
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={schedules.show(schedule.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{schedule.title}</ItemTitle>
                            </Link>
                            {schedule.recurrence !== 'none' && (
                                <Badge variant="outline">
                                    {formatLabel(schedule.recurrence)}
                                </Badge>
                            )}
                            {schedule.all_day && (
                                <Badge variant="secondary">All day</Badge>
                            )}
                        </div>
                        {schedule.description ? (
                            <ItemDescription>
                                {stripMarkdown(schedule.description)}
                            </ItemDescription>
                        ) : null}
                        <ItemMeta>
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="size-3.5" />
                                {formatDateTimeValue(
                                    schedule.starts_at,
                                    schedule.all_day,
                                )}
                                {schedule.ends_at
                                    ? ` – ${formatDateTimeValue(schedule.ends_at, schedule.all_day)}`
                                    : ''}
                            </span>
                            {schedule.location ? (
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="size-3.5" />
                                    {schedule.location}
                                </span>
                            ) : null}
                            {schedule.recurrence !== 'none' && (
                                <span className="inline-flex items-center gap-1">
                                    <Repeat className="size-3.5" />
                                    {formatLabel(schedule.recurrence)}
                                </span>
                            )}
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

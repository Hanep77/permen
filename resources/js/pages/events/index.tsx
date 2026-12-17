'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Calendar, MapPin, Plus } from 'lucide-react';
import events from '@/routes/events';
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
    eventWhenOptions,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { EventDrawer } from '@/components/events/event-drawer';
import { formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Event {
    id: number;
    title: string;
    description: string | null;
    location: string | null;
    url: string | null;
    starts_at: string;
    ends_at: string | null;
    all_day: boolean;
    is_past: boolean;
}

interface Filters {
    search?: string;
    when?: string;
}

export default function EventsIndex({
    events: eventsData,
    filters,
}: {
    events: Paginated<Event>;
    filters: Filters;
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        events.index().url,
        {
            search: filters.search || '',
            when: filters.when || '',
        },
        'permen:events:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Events', href: events.index().url },
    ];

    (
        EventsIndex as typeof EventsIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Events"
            description="Keep track of dated events and gatherings"
            createHref={events.create().url}
            createLabel="New Event"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Event
                </Button>
            }
            emptyTitle="No events yet"
            emptyDescription="Create your first event to keep track of what's coming up."
            emptyActionLabel="Create Event"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <EventDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={eventsData.data.length === 0}
            paginationLinks={eventsData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search events..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.when,
                            onChange: (value) => update('when', value),
                            options: eventWhenOptions,
                            placeholder: 'When',
                            widthClassName: 'w-[160px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {eventsData.data.map((event) => (
                    <CrudListItem
                        key={event.id}
                        rowHref={events.show(event.id).url}
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={events.show(event.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{event.title}</ItemTitle>
                            </Link>
                            {event.all_day && (
                                <Badge variant="secondary">All day</Badge>
                            )}
                            {event.is_past && (
                                <Badge variant="outline">Past</Badge>
                            )}
                        </div>
                        {event.description ? (
                            <ItemDescription>
                                {stripMarkdown(event.description)}
                            </ItemDescription>
                        ) : null}
                        <ItemMeta>
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="size-3.5" />
                                {formatDateTimeValue(
                                    event.starts_at,
                                    event.all_day,
                                )}
                                {event.ends_at
                                    ? ` – ${formatDateTimeValue(event.ends_at, event.all_day)}`
                                    : ''}
                            </span>
                            {event.location ? (
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="size-3.5" />
                                    {event.location}
                                </span>
                            ) : null}
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

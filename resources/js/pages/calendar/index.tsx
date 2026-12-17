'use client';

import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import calendar from '@/routes/calendar';
import schedules from '@/routes/schedules';
import events from '@/routes/events';
import todos from '@/routes/todos';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge, statusVariants } from '@/components/crud';
import { cn, dateInputValueFromNow, formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface CalendarItem {
    type: 'schedule' | 'event' | 'todo';
    id: number;
    title: string;
    starts_at: string;
    ends_at: string | null;
    date: string;
    end_date: string | null;
    all_day: boolean;
    location: string | null;
    meta: string | null;
    status: string | null;
}

interface Props {
    month: string;
    prevMonth: string;
    nextMonth: string;
    gridStart: string;
    gridEnd: string;
    today: string;
    items: CalendarItem[];
}

const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const typeChipClasses: Record<CalendarItem['type'], string> = {
    schedule: 'bg-primary-container text-on-primary-container',
    event: 'bg-secondary-container text-on-secondary-container',
    todo: 'bg-tertiary-container text-on-tertiary-container',
};

const typeLabels: Record<CalendarItem['type'], string> = {
    schedule: 'Schedule',
    event: 'Event',
    todo: 'Todo',
};

function parseDateOnly(value: string): Date {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);

    return new Date(year, (month ?? 1) - 1, day ?? 1, 12);
}

function formatYmd(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateKeysBetween(start: Date, end: Date): string[] {
    const keys: string[] = [];
    const cursor = new Date(start);
    const last = new Date(end);
    cursor.setHours(12, 0, 0, 0);
    last.setHours(12, 0, 0, 0);

    while (cursor <= last && keys.length < 370) {
        keys.push(formatYmd(cursor));
        cursor.setDate(cursor.getDate() + 1);
    }

    if (keys.length === 0) {
        return [formatYmd(start)];
    }

    return keys;
}

function itemDateKeys(item: CalendarItem): string[] {
    if (item.type === 'todo') {
        return [item.date.slice(0, 10)];
    }

    if (item.all_day) {
        const start = parseDateOnly(item.date);
        const end = item.end_date ? parseDateOnly(item.end_date) : start;

        return dateKeysBetween(start, end >= start ? end : start);
    }

    const start = new Date(item.starts_at);

    if (!item.ends_at) {
        return [formatYmd(start)];
    }

    const end = new Date(item.ends_at);

    if (Number.isNaN(end.getTime()) || end <= start) {
        return [formatYmd(start)];
    }

    return dateKeysBetween(start, new Date(end.getTime() - 1));
}

function itemHref(item: CalendarItem): string {
    if (item.type === 'schedule') {
        return schedules.show(item.id).url;
    }

    if (item.type === 'event') {
        return events.show(item.id).url;
    }

    return todos.show(item.id).url;
}

function itemTimeLabel(item: CalendarItem): string {
    if (item.type === 'todo') {
        return 'Due';
    }

    if (item.all_day) {
        if (
            item.end_date &&
            item.end_date.slice(0, 10) !== item.date.slice(0, 10)
        ) {
            return `All day · ${formatDateOnlyValue(item.date, {
                month: 'short',
                day: 'numeric',
            })} – ${formatDateOnlyValue(item.end_date, {
                month: 'short',
                day: 'numeric',
            })}`;
        }

        return 'All day';
    }

    const start = new Date(item.starts_at);
    const startTime = start.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
    });

    if (!item.ends_at) {
        return startTime;
    }

    const end = new Date(item.ends_at);
    const endTime = end.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
    });

    if (formatYmd(start) === formatYmd(end)) {
        return `${startTime} – ${endTime}`;
    }

    const startLabel = start.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
    const endLabel = end.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

    return `${startLabel} – ${endLabel}`;
}

export default function CalendarIndex({
    month,
    prevMonth,
    nextMonth,
    gridStart,
    gridEnd,
    today,
    items,
}: Props) {
    const localToday = dateInputValueFromNow(0) || today;
    const initialSelectedDate =
        localToday.slice(0, 7) === month ? localToday : `${month}-01`;
    const [selectedDate, setSelectedDate] = useState(initialSelectedDate);

    useEffect(() => {
        const current = dateInputValueFromNow(0) || today;

        setSelectedDate(
            current.slice(0, 7) === month ? current : `${month}-01`,
        );
    }, [month, today]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const params = new URLSearchParams(window.location.search);

        if (!params.has('month')) {
            const localMonth = localToday.slice(0, 7);

            if (localMonth !== month) {
                router.get(
                    calendar.index({ query: { month: localMonth } }).url,
                    {},
                    { replace: true, preserveState: true },
                );
            }
        }
    }, [localToday, month]);

    const gridDays = useMemo(() => {
        const days: string[] = [];
        const cursor = parseDateOnly(gridStart);
        const end = parseDateOnly(gridEnd);

        while (cursor <= end) {
            days.push(formatYmd(cursor));
            cursor.setDate(cursor.getDate() + 1);
        }

        return days;
    }, [gridStart, gridEnd]);

    const itemsByDate = useMemo(() => {
        const map = new Map<string, CalendarItem[]>();

        for (const item of items) {
            for (const key of itemDateKeys(item)) {
                const list = map.get(key) ?? [];
                list.push(item);
                map.set(key, list);
            }
        }

        return map;
    }, [items]);

    const selectedItems = itemsByDate.get(selectedDate) ?? [];
    const monthLabel = parseDateOnly(`${month}-01`).toLocaleDateString(
        undefined,
        {
            month: 'long',
            year: 'numeric',
        },
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Calendar', href: calendar.index().url },
    ];

    (
        CalendarIndex as typeof CalendarIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const goToMonth = (targetMonth: string) => {
        router.get(
            calendar.index({ query: { month: targetMonth } }).url,
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const goToToday = () => {
        const current = dateInputValueFromNow(0) || today;

        setSelectedDate(current);

        if (current.slice(0, 7) !== month) {
            goToMonth(current.slice(0, 7));
        }
    };

    return (
        <>
            <Head title="Calendar" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Calendar
                    </h1>
                    <p className="text-body-medium text-on-surface-variant mt-1">
                        See your schedules, events and todo due dates in one
                        place.
                    </p>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <CalendarDays className="text-primary size-5" />
                                <CardTitle className="capitalize">
                                    {monthLabel}
                                </CardTitle>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    variant="outlined"
                                    size="sm"
                                    onClick={() => goToMonth(prevMonth)}
                                    aria-label="Previous month"
                                    title="Previous month"
                                >
                                    <ChevronLeft className="size-4" />
                                    Previous month
                                </Button>
                                <Button
                                    variant="outlined"
                                    size="sm"
                                    onClick={() => goToMonth(nextMonth)}
                                    aria-label="Next month"
                                    title="Next month"
                                >
                                    Next month
                                    <ChevronRight className="size-4" />
                                </Button>
                                <Button
                                    variant="tonal"
                                    size="sm"
                                    onClick={goToToday}
                                    aria-label="Go to today"
                                    title="Go to today"
                                >
                                    Today
                                </Button>
                            </div>
                        </div>
                        <div className="text-body-small text-on-surface-variant mt-3 flex flex-wrap items-center gap-3">
                            {(
                                Object.keys(
                                    typeLabels,
                                ) as CalendarItem['type'][]
                            ).map((type) => (
                                <span
                                    key={type}
                                    className="inline-flex items-center gap-2"
                                >
                                    <span
                                        className={cn(
                                            'inline-flex h-5 items-center rounded-sm px-2 text-[11px] font-medium',
                                            typeChipClasses[type],
                                        )}
                                    >
                                        {typeLabels[type]}
                                    </span>
                                </span>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <div className="overflow-x-auto">
                            <div className="min-w-[720px]">
                                <div className="border-outline-variant grid grid-cols-7 border-b">
                                    {weekdayLabels.map((label) => (
                                        <div
                                            key={label}
                                            className="text-label-medium text-on-surface-variant px-2 py-2 text-center"
                                        >
                                            {label}
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-7">
                                    {gridDays.map((day) => {
                                        const dayItems =
                                            itemsByDate.get(day) ?? [];
                                        const isCurrentMonth =
                                            day.slice(0, 7) === month;
                                        const isToday = day === localToday;
                                        const isSelected = day === selectedDate;
                                        const visibleItems = dayItems.slice(
                                            0,
                                            3,
                                        );

                                        return (
                                            <button
                                                key={day}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedDate(day)
                                                }
                                                aria-label={formatDateOnlyValue(
                                                    day,
                                                    {
                                                        weekday: 'long',
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric',
                                                    },
                                                )}
                                                aria-current={
                                                    isToday ? 'date' : undefined
                                                }
                                                aria-pressed={isSelected}
                                                className={cn(
                                                    'border-outline-variant hover:bg-on-surface/5 min-h-28 border-r border-b p-1.5 text-left transition-colors last:border-r-0',
                                                    !isCurrentMonth &&
                                                        'bg-surface-container-low/50',
                                                    isSelected &&
                                                        'bg-primary/8 ring-primary ring-2 ring-inset',
                                                )}
                                            >
                                                <div className="mb-1 flex items-center justify-between">
                                                    <span
                                                        className={cn(
                                                            'text-body-small inline-flex size-7 items-center justify-center rounded-full',
                                                            isToday
                                                                ? 'bg-primary text-on-primary font-medium'
                                                                : isCurrentMonth
                                                                  ? 'text-on-surface'
                                                                  : 'text-on-surface-variant/60',
                                                        )}
                                                    >
                                                        {Number(
                                                            day.slice(8, 10),
                                                        )}
                                                    </span>
                                                    {dayItems.length > 0 ? (
                                                        <span className="text-body-small text-on-surface-variant">
                                                            {dayItems.length}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <div className="space-y-1">
                                                    {visibleItems.map(
                                                        (item, index) => (
                                                            <span
                                                                key={`${item.type}-${item.id}-${item.starts_at}-${index}`}
                                                                className={cn(
                                                                    'block truncate rounded-sm px-1.5 py-0.5 text-[11px] font-medium',
                                                                    typeChipClasses[
                                                                        item
                                                                            .type
                                                                    ],
                                                                    item.type ===
                                                                        'todo' &&
                                                                        (item.status ===
                                                                            'completed' ||
                                                                            item.status ===
                                                                                'cancelled') &&
                                                                        'line-through opacity-60',
                                                                )}
                                                            >
                                                                {item.title}
                                                            </span>
                                                        ),
                                                    )}
                                                    {dayItems.length > 3 ? (
                                                        <span className="text-body-small text-on-surface-variant block px-1">
                                                            +
                                                            {dayItems.length -
                                                                3}{' '}
                                                            more
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle>
                            {formatDateOnlyValue(selectedDate, {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                            })}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                        {selectedItems.length === 0 ? (
                            <p className="text-body-medium text-on-surface-variant">
                                No schedules, events or todos on this day.
                            </p>
                        ) : (
                            <div className="divide-outline-variant divide-y">
                                {selectedItems.map((item) => (
                                    <Link
                                        key={`${item.type}-${item.id}-${item.starts_at}`}
                                        href={itemHref(item)}
                                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-80"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="text-body-large text-on-surface truncate">
                                                    {item.title}
                                                </p>
                                                <Badge
                                                    variant="outline"
                                                    className="h-6 text-[11px]"
                                                >
                                                    {typeLabels[item.type]}
                                                </Badge>
                                                {item.type === 'todo' &&
                                                item.status ? (
                                                    <StatusBadge
                                                        value={item.status}
                                                        variants={
                                                            statusVariants.todo
                                                        }
                                                    />
                                                ) : null}
                                            </div>
                                            <div className="text-body-small text-on-surface-variant mt-1 flex flex-wrap items-center gap-2">
                                                <span>
                                                    {itemTimeLabel(item)}
                                                </span>
                                                {item.location ? (
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="size-3.5" />
                                                        {item.location}
                                                    </span>
                                                ) : null}
                                                {item.meta ? (
                                                    <span>{item.meta}</span>
                                                ) : null}
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

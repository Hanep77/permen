'use client';

import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Archive,
    ArchiveRestore,
    Briefcase,
    CalendarDays,
    Check,
    CircleCheck,
    ClipboardList,
    Clock,
    ExternalLink,
    Mail,
    Plus,
    Repeat2,
    RotateCcw,
    SquareTerminal,
    Target,
    Users,
    Wallet,
    type LucideIcon,
} from 'lucide-react';
import inbox from '@/routes/inbox';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import {
    CrudFilterBar,
    CrudList,
    CrudListItem,
    CrudPagination,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    StatusBadge,
    formatLabel,
    inboxStatusOptions,
    statusVariants,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { InboxItemDrawer } from '@/components/inbox/inbox-item-drawer';
import { cn, formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Report {
    key: string;
    category: string;
    category_label: string;
    title: string;
    body: string;
    severity: string;
    action_label: string;
    action_url: string;
    occurred_at: string | null;
    is_read: boolean;
    is_archived: boolean;
}

interface InboxItem {
    id: number;
    title: string;
    content: string | null;
    status: string;
    converted_to: string | null;
    converted_id: number | null;
    created_at: string;
}

interface Props {
    reports: Report[];
    reportFilter: string;
    reportCounts: {
        all: number;
        unread: number;
        archived: number;
    };
    items: Paginated<InboxItem>;
    filters: {
        search: string;
        status: string;
    };
}

const categoryIcons: Record<string, LucideIcon> = {
    briefing: ClipboardList,
    todos: CircleCheck,
    goals: Target,
    projects: SquareTerminal,
    habits: Repeat2,
    calendar: CalendarDays,
    finance: Wallet,
    people: Users,
    opportunities: Briefcase,
};

const severityVariants: Record<string, NonNullable<BadgeProps['variant']>> = {
    urgent: 'destructive',
    warning: 'warning',
    info: 'secondary',
};

export default function InboxIndex({
    reports,
    reportFilter,
    reportCounts,
    items,
    filters,
}: Props) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        inbox.index().url,
        {
            search: filters.search || '',
            status: filters.status || 'unread',
            report_filter: reportFilter || 'all',
        },
        'permen:inbox:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Inbox', href: inbox.index().url },
    ];

    (
        InboxIndex as typeof InboxIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const reportTabs = [
        { value: 'all', label: 'All', count: reportCounts.all },
        { value: 'unread', label: 'Unread', count: reportCounts.unread },
        {
            value: 'archived',
            label: 'Archived',
            count: reportCounts.archived,
        },
    ];

    const updateReportState = (
        report: Report,
        changes: { read?: boolean; archived?: boolean },
    ) => {
        router.post(
            inbox.reports.state().url,
            { key: report.key, ...changes },
            { preserveScroll: true, preserveState: true },
        );
    };

    const processItem = (item: InboxItem) => {
        router.post(
            inbox.items.process(item.id).url,
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const reopenItem = (item: InboxItem) => {
        router.post(
            inbox.items.reopen(item.id).url,
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const convertItem = (item: InboxItem, target: 'todo' | 'note') => {
        router.post(inbox.items.convert(item.id).url, { target });
    };

    return (
        <>
            <Head title="Inbox" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-headline-small text-on-surface">
                            Inbox
                        </h1>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Your life briefing and capture queue
                        </p>
                    </div>
                    <Button onClick={() => setIsDrawerOpen(true)}>
                        <Plus className="size-5" />
                        New Capture
                    </Button>
                </div>

                <Card>
                    <CardHeader className="gap-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <CardTitle>Briefing</CardTitle>
                                <p className="text-body-medium text-on-surface-variant mt-1">
                                    Generated from your goals, habits, calendar,
                                    finance, and people.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {reportTabs.map((tab) => (
                                    <Button
                                        key={tab.value}
                                        type="button"
                                        size="sm"
                                        variant={
                                            values.report_filter === tab.value
                                                ? 'tonal'
                                                : 'ghost'
                                        }
                                        onClick={() =>
                                            update('report_filter', tab.value)
                                        }
                                    >
                                        {tab.label}
                                        <Badge variant="secondary">
                                            {tab.count}
                                        </Badge>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-0">
                        {reports.length === 0 ? (
                            <p className="text-body-medium text-on-surface-variant">
                                No reports match this filter.
                            </p>
                        ) : (
                            reports.map((report) => {
                                const Icon =
                                    categoryIcons[report.category] ??
                                    ClipboardList;

                                return (
                                    <div
                                        key={report.key}
                                        className={cn(
                                            'rounded-md border p-4',
                                            report.is_read
                                                ? 'border-outline-variant'
                                                : 'border-primary/40 bg-primary/5',
                                        )}
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Icon className="text-on-surface-variant size-4" />
                                                    {!report.is_read ? (
                                                        <span
                                                            className="bg-primary size-2 rounded-full"
                                                            aria-label="Unread"
                                                        />
                                                    ) : null}
                                                    <Badge variant="outline">
                                                        {report.category_label}
                                                    </Badge>
                                                    <StatusBadge
                                                        value={report.severity}
                                                        variants={
                                                            severityVariants
                                                        }
                                                    />
                                                </div>
                                                <h3
                                                    className={cn(
                                                        'text-body-large text-on-surface mt-2',
                                                        !report.is_read &&
                                                            'font-semibold',
                                                    )}
                                                >
                                                    {report.title}
                                                </h3>
                                                <p className="text-body-medium text-on-surface-variant mt-1">
                                                    {report.body}
                                                </p>
                                                {report.occurred_at ? (
                                                    <p className="text-label-small text-on-surface-variant mt-2 inline-flex items-center gap-1">
                                                        <Clock className="size-3.5" />
                                                        Received{' '}
                                                        {formatDateTimeValue(
                                                            report.occurred_at,
                                                        )}
                                                    </p>
                                                ) : null}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    as={Link}
                                                    href={report.action_url}
                                                >
                                                    {report.action_label}
                                                    <ExternalLink className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        updateReportState(
                                                            report,
                                                            {
                                                                read: !report.is_read,
                                                            },
                                                        )
                                                    }
                                                >
                                                    {report.is_read ? (
                                                        <Mail className="size-4" />
                                                    ) : (
                                                        <Check className="size-4" />
                                                    )}
                                                    {report.is_read
                                                        ? 'Mark unread'
                                                        : 'Mark read'}
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        updateReportState(
                                                            report,
                                                            {
                                                                archived:
                                                                    !report.is_archived,
                                                            },
                                                        )
                                                    }
                                                >
                                                    {report.is_archived ? (
                                                        <ArchiveRestore className="size-4" />
                                                    ) : (
                                                        <Archive className="size-4" />
                                                    )}
                                                    {report.is_archived
                                                        ? 'Unarchive'
                                                        : 'Archive'}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="gap-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <CardTitle>Capture Queue</CardTitle>
                                <p className="text-body-medium text-on-surface-variant mt-1">
                                    Quick notes and tasks waiting to be
                                    processed.
                                </p>
                            </div>
                            <Button
                                variant="tonal"
                                size="sm"
                                onClick={() => setIsDrawerOpen(true)}
                            >
                                <Plus className="size-4" />
                                New Capture
                            </Button>
                        </div>
                        <CrudFilterBar
                            searchValue={values.search}
                            onSearchChange={(value) => set('search', value)}
                            searchPlaceholder="Search captures..."
                            onSubmit={submit}
                            fields={[
                                {
                                    value: values.status,
                                    onChange: (value) =>
                                        update('status', value),
                                    options: inboxStatusOptions,
                                    placeholder: 'Status',
                                    widthClassName: 'w-[190px]',
                                },
                            ]}
                        />
                    </CardHeader>
                    <CardContent className="pt-0">
                        {items.data.length === 0 ? (
                            <EmptyState
                                title="No captures"
                                description="Use Quick Capture to add a thought or task for later triage."
                                action={{
                                    label: 'New Capture',
                                    href: inbox.items.create().url,
                                    onClick: () => setIsDrawerOpen(true),
                                }}
                            />
                        ) : (
                            <CrudList>
                                {items.data.map((item) => (
                                    <CrudListItem
                                        key={item.id}
                                        rowHref={inbox.items.show(item.id).url}
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Link
                                                        href={
                                                            inbox.items.show(
                                                                item.id,
                                                            ).url
                                                        }
                                                        className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                                                    >
                                                        <ItemTitle>
                                                            {item.title}
                                                        </ItemTitle>
                                                    </Link>
                                                    <StatusBadge
                                                        value={item.status}
                                                        variants={
                                                            statusVariants.inbox
                                                        }
                                                    />
                                                    {item.converted_to ? (
                                                        <Badge variant="outline">
                                                            Converted to{' '}
                                                            {formatLabel(
                                                                item.converted_to,
                                                            )}
                                                        </Badge>
                                                    ) : null}
                                                </div>
                                                {item.content ? (
                                                    <ItemDescription>
                                                        {stripMarkdown(
                                                            item.content,
                                                        )}
                                                    </ItemDescription>
                                                ) : null}
                                                <ItemMeta>
                                                    <span>
                                                        Captured{' '}
                                                        {formatDateTimeValue(
                                                            item.created_at,
                                                        )}
                                                    </span>
                                                </ItemMeta>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {item.converted_to === null ? (
                                                    <>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                convertItem(
                                                                    item,
                                                                    'todo',
                                                                )
                                                            }
                                                        >
                                                            <CircleCheck className="size-4" />
                                                            To Todo
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                convertItem(
                                                                    item,
                                                                    'note',
                                                                )
                                                            }
                                                        >
                                                            <ClipboardList className="size-4" />
                                                            To Note
                                                        </Button>
                                                    </>
                                                ) : null}
                                                {item.status === 'unread' ? (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            processItem(item)
                                                        }
                                                    >
                                                        <Check className="size-4" />
                                                        Process
                                                    </Button>
                                                ) : item.converted_to ===
                                                  null ? (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            reopenItem(item)
                                                        }
                                                    >
                                                        <RotateCcw className="size-4" />
                                                        Reopen
                                                    </Button>
                                                ) : null}
                                            </div>
                                        </div>
                                    </CrudListItem>
                                ))}
                            </CrudList>
                        )}
                        <CrudPagination links={items.links} />
                    </CardContent>
                </Card>

                <InboxItemDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            </div>
        </>
    );
}

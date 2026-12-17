'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Calendar, Plus } from 'lucide-react';
import journal from '@/routes/journal';
import { Button } from '@/components/ui/button';
import {
    CrudFilterBar,
    CrudIndexLayout,
    CrudList,
    CrudListItem,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    StatusBadge,
    journalMoodOptions,
    statusVariants,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { JournalDrawer } from '@/components/journal/journal-drawer';
import { formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface JournalEntry {
    id: number;
    entry_date: string;
    title: string;
    content: string;
    mood: string | null;
}

interface Filters {
    search?: string;
    mood?: string;
}

export default function JournalIndex({
    entries,
    filters,
}: {
    entries: Paginated<JournalEntry>;
    filters: Filters;
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        journal.index().url,
        {
            search: filters.search || '',
            mood: filters.mood || '',
        },
        'permen:journal:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Journal', href: journal.index().url },
    ];

    (
        JournalIndex as typeof JournalIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Journal"
            description="Reflect on your days and capture your thoughts"
            createHref={journal.create().url}
            createLabel="New Entry"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Entry
                </Button>
            }
            emptyTitle="No journal entries yet"
            emptyDescription="Write your first entry to start reflecting on your days."
            emptyActionLabel="Write Entry"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <JournalDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={entries.data.length === 0}
            paginationLinks={entries.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search journal entries..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.mood,
                            onChange: (value) => update('mood', value),
                            options: journalMoodOptions,
                            placeholder: 'Mood',
                            widthClassName: 'w-[150px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {entries.data.map((entry) => (
                    <CrudListItem
                        key={entry.id}
                        rowHref={journal.show(entry.id).url}
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={journal.show(entry.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{entry.title}</ItemTitle>
                            </Link>
                            {entry.mood ? (
                                <StatusBadge
                                    value={entry.mood}
                                    variants={statusVariants.mood}
                                />
                            ) : null}
                        </div>
                        <ItemDescription>
                            {stripMarkdown(entry.content)}
                        </ItemDescription>
                        <ItemMeta>
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="size-3.5" />
                                {formatDateOnlyValue(entry.entry_date, {
                                    weekday: 'short',
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                })}
                            </span>
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

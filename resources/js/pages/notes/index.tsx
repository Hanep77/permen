'use client';

import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { NotepadText } from 'lucide-react';
import notes from '@/routes/notes';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import {
    CrudFilterBar,
    CrudPagination,
    scopeOptions,
    type Paginated,
    type RelatedRef,
} from '@/components/crud';
import { NewNoteButton } from '@/components/notes/new-note-button';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { formatTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface NoteRecord {
    id: number;
    title: string;
    content: string;
    project_id: number | null;
    goal_id: number | null;
    learning_item_id: number | null;
    project: RelatedRef | null;
    goal: RelatedRef | null;
    learning_item: RelatedRef | null;
    updated_at: string;
    created_at: string;
}

interface Filters {
    search?: string;
    project_id?: string;
    goal_id?: string;
    learning_item_id?: string;
    scope?: string;
}

interface Props {
    notes: Paginated<NoteRecord>;
    filters: Filters;
}

function formatNoteDate(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    const date = new Date(value);
    const now = new Date();

    if (date.toDateString() === now.toDateString()) {
        return formatTimeValue(date);
    }

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    });
}

export default function NotesIndex({ notes: notesData, filters }: Props) {
    const [searchValue, setSearchValue] = useState(filters.search ?? '');
    const [scopeValue, setScopeValue] = useState(
        filters.scope || 'independent',
    );

    useEffect(() => {
        setSearchValue(filters.search ?? '');
        setScopeValue(filters.scope || 'independent');
    }, [filters.search, filters.scope]);

    const applyFilters = (nextSearch: string, nextScope: string) => {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.search = nextSearch.trim();
        }

        if (nextScope !== '' && nextScope !== 'independent') {
            params.scope = nextScope;
        }

        router.get(notes.index().url, params, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        applyFilters(searchValue, scopeValue);
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Notes', href: notes.index().url },
    ];

    (
        NotesIndex as typeof NotesIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Notes" />
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-headline-small text-on-surface">
                            Notes
                        </h1>
                        <p className="text-body-medium text-on-surface-variant mt-1">
                            Capture and organize your thoughts
                        </p>
                    </div>
                    <NewNoteButton label="New Note" />
                </div>

                <CrudFilterBar
                    searchValue={searchValue}
                    onSearchChange={setSearchValue}
                    searchPlaceholder="Search notes..."
                    onSubmit={handleSearchSubmit}
                    fields={[
                        {
                            value: scopeValue,
                            onChange: (value) => {
                                setScopeValue(value);
                                applyFilters(searchValue, value);
                            },
                            options: scopeOptions,
                            placeholder: 'Scope',
                            widthClassName: 'w-[160px]',
                        },
                    ]}
                />

                {notesData.data.length === 0 ? (
                    <Card variant="outlined">
                        <EmptyState
                            title={
                                filters.search
                                    ? 'No matching notes'
                                    : 'No notes yet'
                            }
                            description={
                                filters.search
                                    ? 'Try a different search term or scope.'
                                    : 'Create your first note to start capturing ideas.'
                            }
                            icon={<NotepadText />}
                            action={{
                                label: 'New Note',
                                onClick: () => {
                                    router.post(notes.quick().url);
                                },
                            }}
                        />
                    </Card>
                ) : (
                    <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
                        {notesData.data.map((note) => {
                            const preview = stripMarkdown(note.content);

                            return (
                                <Link
                                    key={note.id}
                                    href={notes.show(note.id).url}
                                    className="focus-visible:ring-primary mb-4 block break-inside-avoid rounded-md focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    <Card
                                        variant="outlined"
                                        className="hover:bg-surface-container-low hover:border-outline hover:shadow-elevation-1 px-4 py-4 transition-all sm:px-5"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <h3 className="text-body-large text-on-surface truncate font-medium">
                                                {note.title || 'Untitled'}
                                            </h3>
                                            <span className="text-body-small text-on-surface-variant shrink-0">
                                                {formatNoteDate(
                                                    note.updated_at,
                                                )}
                                            </span>
                                        </div>
                                        {preview !== '' ? (
                                            <p className="text-body-medium text-on-surface-variant mt-1 line-clamp-3">
                                                {preview}
                                            </p>
                                        ) : null}
                                        {note.project ||
                                        note.goal ||
                                        note.learning_item ? (
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {note.project ? (
                                                    <span className="bg-surface-container-high text-label-small text-on-surface-variant rounded-full px-2 py-0.5">
                                                        {note.project.title}
                                                    </span>
                                                ) : null}
                                                {note.goal ? (
                                                    <span className="bg-surface-container-high text-label-small text-on-surface-variant rounded-full px-2 py-0.5">
                                                        {note.goal.title}
                                                    </span>
                                                ) : null}
                                                {note.learning_item ? (
                                                    <span className="bg-surface-container-high text-label-small text-on-surface-variant rounded-full px-2 py-0.5">
                                                        {
                                                            note.learning_item
                                                                .title
                                                        }
                                                    </span>
                                                ) : null}
                                            </div>
                                        ) : null}
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                )}

                <CrudPagination links={notesData.links} />
            </div>
        </>
    );
}

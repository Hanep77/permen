'use client';

import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search as SearchIcon } from 'lucide-react';
import goals from '@/routes/goals';
import projects from '@/routes/projects';
import todos from '@/routes/todos';
import learningItems from '@/routes/learning-items';
import notes from '@/routes/notes';
import resources from '@/routes/resources';
import opportunities from '@/routes/opportunities';
import schedules from '@/routes/schedules';
import events from '@/routes/events';
import habits from '@/routes/habits';
import journal from '@/routes/journal';
import questionBanks from '@/routes/question-banks';
import transactions from '@/routes/transactions';
import people from '@/routes/people';
import search from '@/routes/search';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { BreadcrumbItem } from '@/types/navigation';
import { stripMarkdown } from '@/components/ui/markdown-content';

interface SearchItem {
    id: number;
    title: string;
    excerpt: string;
    meta: string | null;
}

interface SearchGroup {
    key: string;
    label: string;
    items: SearchItem[];
}

interface Props {
    query: string;
    groups: SearchGroup[];
}

const showUrl: Record<string, (id: number) => string> = {
    goals: (id) => goals.show(id).url,
    projects: (id) => projects.show(id).url,
    todos: (id) => todos.show(id).url,
    learning_items: (id) => learningItems.show(id).url,
    notes: (id) => notes.show(id).url,
    resources: (id) => resources.show(id).url,
    opportunities: (id) => opportunities.show(id).url,
    schedules: (id) => schedules.show(id).url,
    events: (id) => events.show(id).url,
    journal_entries: (id) => journal.show(id).url,
    habits: (id) => habits.show(id).url,
    question_banks: (id) => questionBanks.show(id).url,
    transactions: (id) => transactions.show(id).url,
    people: (id) => people.show(id).url,
};

export default function SearchIndex({ query, groups }: Props) {
    const [value, setValue] = useState(query);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Search', href: search.index().url },
    ];

    (
        SearchIndex as typeof SearchIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            search.index().url,
            { q: value.trim() },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const nonEmptyGroups = groups.filter((group) => group.items.length > 0);
    const totalResults = nonEmptyGroups.reduce(
        (sum, group) => sum + group.items.length,
        0,
    );
    const hasQuery = query.trim().length >= 2;

    return (
        <>
            <Head title={query === '' ? 'Search' : `Search: ${query}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Search
                    </h1>
                    <p className="text-body-medium text-on-surface-variant mt-1">
                        Find goals, projects, todos, learning items, notes,
                        resources, opportunities, schedules, events, journal
                        entries, habits, question banks, transactions and
                        people.
                    </p>
                </div>

                <Card>
                    <CardContent className="p-4 pt-4">
                        <form
                            onSubmit={handleSubmit}
                            className="flex items-start gap-2"
                        >
                            <div className="relative min-w-0 flex-1">
                                <SearchIcon className="text-on-surface-variant pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
                                <Input
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    placeholder="Search everything..."
                                    className="bg-surface-container-highest hover:bg-surface-container-highest h-12 rounded-full pr-4 pl-12"
                                    autoFocus
                                />
                            </div>
                            <Button type="submit">Search</Button>
                        </form>
                    </CardContent>
                </Card>

                {!hasQuery ? (
                    <Card variant="filled">
                        <CardContent className="text-body-medium text-on-surface-variant p-6 pt-6">
                            Type at least 2 characters to search across your
                            workspace.
                        </CardContent>
                    </Card>
                ) : totalResults === 0 ? (
                    <Card variant="filled">
                        <CardContent className="text-body-medium text-on-surface-variant p-6 pt-6">
                            No results found for “{query}”.
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        <p className="text-body-medium text-on-surface-variant">
                            {totalResults} result{totalResults === 1 ? '' : 's'}{' '}
                            for “{query}”
                        </p>
                        {nonEmptyGroups.map((group) => (
                            <Card key={group.key}>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-title-medium">
                                        {group.label}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="pt-0">
                                    <div className="divide-outline-variant divide-y">
                                        {group.items.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={
                                                    showUrl[group.key]?.(
                                                        item.id,
                                                    ) ?? '#'
                                                }
                                                className="block space-y-1 py-3 first:pt-0 last:pb-0 hover:opacity-80"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <p className="text-body-large text-on-surface truncate">
                                                        {item.title}
                                                    </p>
                                                    {item.meta ? (
                                                        <Badge variant="outline">
                                                            {item.meta}
                                                        </Badge>
                                                    ) : null}
                                                </div>
                                                {item.excerpt !== '' ? (
                                                    <p className="text-body-medium text-on-surface-variant line-clamp-2">
                                                        {stripMarkdown(
                                                            item.excerpt,
                                                        )}
                                                    </p>
                                                ) : null}
                                            </Link>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

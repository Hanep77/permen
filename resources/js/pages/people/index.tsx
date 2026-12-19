'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Calendar, Mail, Phone, Plus } from 'lucide-react';
import people from '@/routes/people';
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
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { PersonDrawer } from '@/components/people/person-drawer';
import { formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Person {
    id: number;
    name: string;
    relationship: string | null;
    email: string | null;
    phone: string | null;
    last_contacted_at: string | null;
    notes: string | null;
}

interface Filters {
    search?: string;
    relationship?: string;
}

export default function PeopleIndex({
    people: peopleData,
    filters,
    relationships,
}: {
    people: Paginated<Person>;
    filters: Filters;
    relationships: string[];
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        people.index().url,
        {
            search: filters.search || '',
            relationship: filters.relationship || '',
        },
        'permen:people:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'People', href: people.index().url },
    ];

    (
        PeopleIndex as typeof PeopleIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const relationshipOptions = [
        { value: '', label: 'All Relationships' },
        ...relationships.map((relationship) => ({
            value: relationship,
            label: relationship,
        })),
    ];

    return (
        <CrudIndexLayout
            title="People"
            description="Keep track of the people in your life and how to reach them"
            createHref={people.create().url}
            createLabel="New Person"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Person
                </Button>
            }
            emptyTitle="No people yet"
            emptyDescription="Add your first contact to start building your directory."
            emptyActionLabel="Add Person"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <PersonDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={peopleData.data.length === 0}
            paginationLinks={peopleData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search people..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.relationship,
                            onChange: (value) => update('relationship', value),
                            options: relationshipOptions,
                            placeholder: 'Relationship',
                            widthClassName: 'w-[190px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {peopleData.data.map((person) => (
                    <CrudListItem
                        key={person.id}
                        rowHref={people.show(person.id).url}
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={people.show(person.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{person.name}</ItemTitle>
                            </Link>
                            {person.relationship ? (
                                <Badge variant="outline">
                                    {person.relationship}
                                </Badge>
                            ) : null}
                        </div>
                        {person.notes ? (
                            <ItemDescription>
                                {stripMarkdown(person.notes)}
                            </ItemDescription>
                        ) : null}
                        <ItemMeta>
                            {person.email ? (
                                <span className="inline-flex items-center gap-1">
                                    <Mail className="size-3.5" />
                                    {person.email}
                                </span>
                            ) : null}
                            {person.phone ? (
                                <span className="inline-flex items-center gap-1">
                                    <Phone className="size-3.5" />
                                    {person.phone}
                                </span>
                            ) : null}
                            {person.last_contacted_at ? (
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="size-3.5" />
                                    Last contacted{' '}
                                    {formatDateOnlyValue(
                                        person.last_contacted_at,
                                    )}
                                </span>
                            ) : null}
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

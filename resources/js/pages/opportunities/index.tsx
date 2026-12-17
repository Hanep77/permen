'use client';

import { Link } from '@inertiajs/react';
import { useState } from 'react';
import opportunities from '@/routes/opportunities';
import goals from '@/routes/goals';
import projects from '@/routes/projects';
import {
    CrudFilterBar,
    CrudIndexLayout,
    CrudList,
    CrudListItem,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    RelatedLink,
    StatusBadge,
    opportunityStatusOptions,
    priorityOptions,
    scopeOptions,
    statusVariants,
    useCrudFilters,
    type Paginated,
    type RelatedRef,
} from '@/components/crud';
import type { BreadcrumbItem } from '@/types/navigation';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OpportunityDrawer } from '@/components/opportunities/opportunity-drawer';

interface Opportunity {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string;
    due_date: string;
    goal: RelatedRef | null;
    project: RelatedRef | null;
}

interface Filters {
    search?: string;
    status?: string;
    priority?: string;
    goal_id?: string;
    scope?: string;
}

export default function OpportunitiesIndex({
    opportunities: opportunitiesData,
    filters,
}: {
    opportunities: Paginated<Opportunity>;
    filters: Filters;
}) {
    const [isOpportunityDrawerOpen, setIsOpportunityDrawerOpen] =
        useState(false);
    const { values, set, update, submit } = useCrudFilters(
        opportunities.index().url,
        {
            search: filters.search || '',
            status: filters.status || '',
            priority: filters.priority || '',
            scope: filters.scope || 'independent',
        },
        'permen:opportunities:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Opportunities', href: opportunities.index().url },
    ];

    (
        OpportunitiesIndex as typeof OpportunitiesIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Opportunities"
            description="Track and manage your opportunities"
            createHref={opportunities.create().url}
            createLabel="New Opportunity"
            createAction={
                <Button onClick={() => setIsOpportunityDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Opportunity
                </Button>
            }
            emptyTitle="No opportunities yet"
            emptyDescription="Create your first opportunity to start tracking potential wins."
            emptyActionLabel="Create Opportunity"
            emptyActionOnClick={() => setIsOpportunityDrawerOpen(true)}
            drawers={
                <OpportunityDrawer
                    open={isOpportunityDrawerOpen}
                    onClose={() => setIsOpportunityDrawerOpen(false)}
                />
            }
            isEmpty={opportunitiesData.data.length === 0}
            paginationLinks={opportunitiesData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(v) => set('search', v)}
                    searchPlaceholder="Search opportunities..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.status,
                            onChange: (v) => update('status', v),
                            options: opportunityStatusOptions,
                            placeholder: 'Status',
                            widthClassName: 'w-[180px]',
                        },
                        {
                            value: values.priority,
                            onChange: (v) => update('priority', v),
                            options: priorityOptions,
                            placeholder: 'Priority',
                            widthClassName: 'w-[160px]',
                        },
                        {
                            value: values.scope,
                            onChange: (v) => update('scope', v),
                            options: scopeOptions,
                            placeholder: 'Scope',
                            widthClassName: 'w-[160px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {opportunitiesData.data.map((opp) => (
                    <CrudListItem
                        key={opp.id}
                        rowHref={opportunities.show(opp.id).url}
                    >
                        <div className="flex items-center gap-2">
                            <Link
                                href={opportunities.show(opp.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{opp.title}</ItemTitle>
                            </Link>
                            {opp.goal && (
                                <RelatedLink href={goals.show(opp.goal.id).url}>
                                    {opp.goal.title}
                                </RelatedLink>
                            )}
                            {opp.project && (
                                <RelatedLink
                                    href={projects.show(opp.project.id).url}
                                    tone="purple"
                                >
                                    {opp.project.title}
                                </RelatedLink>
                            )}
                        </div>
                        <ItemDescription>
                            {stripMarkdown(opp.description)}
                        </ItemDescription>
                        <ItemMeta>
                            <StatusBadge
                                value={opp.status}
                                variants={statusVariants.opportunity}
                            />
                            <StatusBadge
                                value={opp.priority}
                                variants={statusVariants.priority}
                            />
                            <span>
                                Due:{' '}
                                {new Date(opp.due_date).toLocaleDateString()}
                            </span>
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

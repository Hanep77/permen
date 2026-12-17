'use client';

import { Link } from '@inertiajs/react';
import { useState } from 'react';
import projects from '@/routes/projects';
import goals from '@/routes/goals';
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
    statusOptions,
    statusVariants,
    useCrudFilters,
    type Paginated,
    type RelatedRef,
} from '@/components/crud';
import type { BreadcrumbItem } from '@/types/navigation';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProjectDrawer } from '@/components/projects/project-drawer';

interface Project {
    id: number;
    title: string;
    description: string;
    status: string;
    target_date: string;
    goal: RelatedRef | null;
}

interface Filters {
    search?: string;
    status?: string;
    goal_id?: string;
}

export default function ProjectsIndex({
    projects: projectsData,
    filters,
}: {
    projects: Paginated<Project>;
    filters: Filters;
}) {
    const [isProjectDrawerOpen, setIsProjectDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        projects.index().url,
        {
            search: filters.search || '',
            status: filters.status || '',
        },
        'permen:projects:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Projects', href: projects.index().url },
    ];

    (
        ProjectsIndex as typeof ProjectsIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Projects"
            description="Manage your projects and track progress"
            createHref={projects.create().url}
            createLabel="New Project"
            createAction={
                <Button onClick={() => setIsProjectDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Project
                </Button>
            }
            emptyTitle="No projects yet"
            emptyDescription="Create your first project to start organizing your work."
            emptyActionLabel="Create Project"
            emptyActionOnClick={() => setIsProjectDrawerOpen(true)}
            drawers={
                <ProjectDrawer
                    open={isProjectDrawerOpen}
                    onClose={() => setIsProjectDrawerOpen(false)}
                />
            }
            isEmpty={projectsData.data.length === 0}
            paginationLinks={projectsData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(v) => set('search', v)}
                    searchPlaceholder="Search projects..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.status,
                            onChange: (v) => update('status', v),
                            options: statusOptions,
                            placeholder: 'Status',
                            widthClassName: 'w-[180px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {projectsData.data.map((project) => (
                    <CrudListItem
                        key={project.id}
                        rowHref={projects.show(project.id).url}
                    >
                        <div className="flex items-center gap-2">
                            <Link
                                href={projects.show(project.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{project.title}</ItemTitle>
                            </Link>
                            {project.goal && (
                                <RelatedLink
                                    href={goals.show(project.goal.id).url}
                                >
                                    {project.goal.title}
                                </RelatedLink>
                            )}
                        </div>
                        <ItemDescription>
                            {stripMarkdown(project.description)}
                        </ItemDescription>
                        <ItemMeta>
                            <StatusBadge
                                value={project.status}
                                variants={statusVariants.project}
                            />
                            <span>
                                Target:{' '}
                                {new Date(
                                    project.target_date,
                                ).toLocaleDateString()}
                            </span>
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

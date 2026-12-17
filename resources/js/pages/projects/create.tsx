'use client';

import { Head } from '@inertiajs/react';
import projects from '@/routes/projects';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ProjectForm } from '@/components/projects/project-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

export default function ProjectsCreate({ goals }: { goals: LookupOption[] }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Projects', href: projects.index().url },
        { title: 'Create', href: projects.create().url },
    ];

    (
        ProjectsCreate as typeof ProjectsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Project" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Project
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Define a new project to work towards your goals
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Project Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ProjectForm
                            mode="create"
                            goals={goals}
                            cancelHref={projects.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

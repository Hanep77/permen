'use client';

import { Head } from '@inertiajs/react';
import projects from '@/routes/projects';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ProjectForm,
    type ProjectRecord,
} from '@/components/projects/project-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

export default function ProjectsEdit({
    project,
    goals,
}: {
    project: ProjectRecord;
    goals: LookupOption[];
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Projects', href: projects.index().url },
        { title: project.title, href: projects.show(project.id).url },
        { title: 'Edit', href: projects.edit(project.id).url },
    ];

    (
        ProjectsEdit as typeof ProjectsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${project.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Project
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your project details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Project Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ProjectForm
                            mode="edit"
                            project={project}
                            goals={goals}
                            cancelHref={projects.show(project.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

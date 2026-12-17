'use client';

import { Head } from '@inertiajs/react';
import resources from '@/routes/resources';
import projects from '@/routes/projects';
import goals from '@/routes/goals';
import learningItems from '@/routes/learning-items';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ResourceForm } from '@/components/resources/resource-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    preset: {
        project: LookupOption | null;
        goal: LookupOption | null;
        learningItem: LookupOption | null;
    };
    projects: LookupOption[];
    goals: LookupOption[];
    learningItems: LookupOption[];
}

export default function ResourcesCreate({
    preset,
    projects: projectsList,
    goals: goalsList,
    learningItems: learningItemsList,
}: Props) {
    const presetProject = preset.project;
    const presetGoal = preset.goal;
    const presetLearningItem = preset.learningItem;

    const backHref = presetProject
        ? projects.show(presetProject.id).url
        : presetGoal
          ? goals.show(presetGoal.id).url
          : presetLearningItem
            ? learningItems.show(presetLearningItem.id).url
            : resources.index().url;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        presetProject
            ? {
                  title: presetProject.title,
                  href: projects.show(presetProject.id).url,
              }
            : presetGoal
              ? { title: presetGoal.title, href: goals.show(presetGoal.id).url }
              : presetLearningItem
                ? {
                      title: presetLearningItem.title,
                      href: learningItems.show(presetLearningItem.id).url,
                  }
                : { title: 'Resources', href: resources.index().url },
        { title: 'Create', href: resources.create().url },
    ];

    (
        ResourcesCreate as typeof ResourcesCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Resource" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Resource
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Save a reference material
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Resource Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResourceForm
                            mode="create"
                            preset={preset}
                            projects={projectsList}
                            goals={goalsList}
                            learningItems={learningItemsList}
                            cancelHref={backHref}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

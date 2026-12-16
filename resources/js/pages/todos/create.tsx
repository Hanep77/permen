'use client';

import { Head } from '@inertiajs/react';
import projects from '@/routes/projects';
import goals from '@/routes/goals';
import learningItems from '@/routes/learning-items';
import todos from '@/routes/todos';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    TodoForm,
    type TodoOption,
    type TodoParentPreset,
} from '@/components/todos/todo-form';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    preset: TodoParentPreset;
    projects: TodoOption[];
    goals: TodoOption[];
    learningItems: TodoOption[];
}

export default function TodosCreate({
    preset,
    projects: projectsList,
    goals: goalsList,
    learningItems: learningItemsList,
}: Props) {
    const presetProject = preset.project ?? null;
    const presetGoal = preset.goal ?? null;
    const presetLearningItem = preset.learningItem ?? null;

    const backHref = presetProject
        ? projects.show(presetProject.id).url
        : presetGoal
          ? goals.show(presetGoal.id).url
          : presetLearningItem
            ? learningItems.show(presetLearningItem.id).url
            : todos.index().url;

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
                : { title: 'Todos', href: todos.index().url },
        { title: 'Create', href: todos.create().url },
    ];

    (
        TodosCreate as typeof TodosCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Todo" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Todo
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Add a new task to your list
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Todo Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <TodoForm
                            mode="create"
                            preset={preset}
                            projects={projectsList}
                            goals={goalsList}
                            learningItems={learningItemsList}
                            cancelHref={backHref}
                            submitLabel="Create Todo"
                            processingLabel="Creating..."
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

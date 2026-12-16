'use client';

import { Head } from '@inertiajs/react';
import todos from '@/routes/todos';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    TodoForm,
    type TodoFormTodo,
    type TodoOption,
} from '@/components/todos/todo-form';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    todo: TodoFormTodo;
    projects: TodoOption[];
    goals: TodoOption[];
    learningItems: TodoOption[];
}

export default function TodosEdit({
    todo,
    projects: projectsList,
    goals: goalsList,
    learningItems: learningItemsList,
}: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Todos', href: todos.index().url },
        { title: todo.title, href: todos.show(todo.id).url },
        { title: 'Edit', href: todos.edit(todo.id).url },
    ];

    (
        TodosEdit as typeof TodosEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${todo.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Todo
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your task details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Todo Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <TodoForm
                            mode="edit"
                            todo={todo}
                            projects={projectsList}
                            goals={goalsList}
                            learningItems={learningItemsList}
                            cancelHref={todos.show(todo.id).url}
                            submitLabel="Save Changes"
                            processingLabel="Saving..."
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

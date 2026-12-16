'use client';

import learningItems from '@/routes/learning-items';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { CrudPagination, type Paginated } from '@/components/crud';
import {
    TodoList,
    TodoListItem,
    type TodoListTodo,
} from '@/components/todos/todo-list-item';
import {
    LearningItemLayout,
    type LearningItemSummary,
} from '@/components/learning-items/learning-item-layout';
import { NewTodoButton } from '@/components/todos/todo-drawer';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    learningItem: LearningItemSummary;
    todos: Paginated<TodoListTodo>;
}

export default function LearningItemTodos({
    learningItem,
    todos: todosData,
}: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Learning Items', href: learningItems.index().url },
        {
            title: learningItem.title,
            href: learningItems.show(learningItem.id).url,
        },
        { title: 'Todos', href: learningItems.todos(learningItem.id).url },
    ];

    (
        LearningItemTodos as typeof LearningItemTodos & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <LearningItemLayout learningItem={learningItem} activeTab="todos">
            <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
                    <CardTitle>Todos</CardTitle>
                    <NewTodoButton
                        preset={{
                            learningItem: {
                                id: learningItem.id,
                                title: learningItem.title,
                            },
                        }}
                        label="Add Todo"
                    />
                </CardHeader>
                <CardContent>
                    {todosData.data.length === 0 ? (
                        <EmptyState title="No todos yet" />
                    ) : (
                        <TodoList>
                            {todosData.data.map((todo) => (
                                <TodoListItem key={todo.id} todo={todo} />
                            ))}
                        </TodoList>
                    )}
                    <CrudPagination links={todosData.links} />
                </CardContent>
            </Card>
        </LearningItemLayout>
    );
}

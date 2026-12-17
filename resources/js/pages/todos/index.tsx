'use client';

import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import todos from '@/routes/todos';
import { Button } from '@/components/ui/button';
import {
    CrudFilterBar,
    CrudIndexLayout,
    priorityOptions,
    scopeOptions,
    todoStatusOptions,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { QuickAddTodo } from '@/components/todos/quick-add-todo';
import { TodoDrawer } from '@/components/todos/todo-drawer';
import {
    TodoList,
    TodoListItem,
    type TodoListTodo,
} from '@/components/todos/todo-list-item';
import type { BreadcrumbItem } from '@/types/navigation';

interface Todo extends TodoListTodo {}

interface Filters {
    search?: string;
    status?: string;
    priority?: string;
    project_id?: string;
    goal_id?: string;
    learning_item_id?: string;
    scope?: string;
}

export default function TodosIndex({
    todos: todosData,
    filters,
}: {
    todos: Paginated<Todo>;
    filters: Filters;
}) {
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkProcessing, setBulkProcessing] = useState(false);
    const [isTodoDrawerOpen, setIsTodoDrawerOpen] = useState(false);

    const { values, set, update, submit } = useCrudFilters(
        todos.index().url,
        {
            search: filters.search || '',
            status: filters.status || '',
            priority: filters.priority || '',
            scope: filters.scope || 'independent',
        },
        'permen:todos:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Todos', href: todos.index().url },
    ];

    (
        TodosIndex as typeof TodosIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const selectedSet = new Set(selectedIds);
    const allSelected =
        todosData.data.length > 0 &&
        todosData.data.every((todo) => selectedSet.has(todo.id));

    const toggleSelect = (id: number, checked: boolean) => {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((value) => value !== id),
        );
    };

    const toggleAll = (checked: boolean) => {
        setSelectedIds(checked ? todosData.data.map((todo) => todo.id) : []);
    };

    const bulkUpdate = (status: string) => {
        if (selectedIds.length === 0 || bulkProcessing) {
            return;
        }

        setBulkProcessing(true);
        router.post(
            todos.bulk().url,
            { ids: selectedIds, status },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => setSelectedIds([]),
                onFinish: () => setBulkProcessing(false),
            },
        );
    };

    return (
        <CrudIndexLayout
            title="Todos"
            description="Manage your tasks and stay organized"
            createHref={todos.create().url}
            createLabel="New Todo"
            createAction={
                <Button onClick={() => setIsTodoDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Todo
                </Button>
            }
            emptyTitle="No todos yet"
            emptyDescription="Create your first todo to start tracking tasks."
            emptyActionLabel="Create Todo"
            emptyActionOnClick={() => setIsTodoDrawerOpen(true)}
            drawers={
                <TodoDrawer
                    open={isTodoDrawerOpen}
                    onClose={() => setIsTodoDrawerOpen(false)}
                />
            }
            isEmpty={todosData.data.length === 0}
            paginationLinks={todosData.links}
            filterBar={
                <div className="space-y-3">
                    <QuickAddTodo />
                    <CrudFilterBar
                        searchValue={values.search}
                        onSearchChange={(v) => set('search', v)}
                        searchPlaceholder="Search todos..."
                        onSubmit={submit}
                        fields={[
                            {
                                value: values.status,
                                onChange: (v) => update('status', v),
                                options: todoStatusOptions,
                                placeholder: 'Status',
                                widthClassName: 'w-[160px]',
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
                </div>
            }
        >
            {todosData.data.length > 0 ? (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-body-medium text-on-surface-variant flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={(e) => toggleAll(e.target.checked)}
                            className="accent-primary size-4"
                        />
                        Select all on page
                    </label>
                    {selectedIds.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-body-medium text-on-surface-variant">
                                {selectedIds.length} selected
                            </span>
                            <Button
                                size="sm"
                                variant="tonal"
                                onClick={() => bulkUpdate('completed')}
                                disabled={bulkProcessing}
                            >
                                Complete
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => bulkUpdate('cancelled')}
                                disabled={bulkProcessing}
                            >
                                Cancel
                            </Button>
                            <Button
                                size="sm"
                                variant="text"
                                onClick={() => bulkUpdate('todo')}
                                disabled={bulkProcessing}
                            >
                                Reopen
                            </Button>
                            <Button
                                size="sm"
                                variant="text"
                                onClick={() => setSelectedIds([])}
                                disabled={bulkProcessing}
                            >
                                Clear
                            </Button>
                        </div>
                    ) : null}
                </div>
            ) : null}
            <TodoList>
                {todosData.data.map((todo) => (
                    <TodoListItem
                        key={todo.id}
                        todo={todo}
                        selected={selectedSet.has(todo.id)}
                        onSelectChange={(checked) =>
                            toggleSelect(todo.id, checked)
                        }
                    />
                ))}
            </TodoList>
        </CrudIndexLayout>
    );
}

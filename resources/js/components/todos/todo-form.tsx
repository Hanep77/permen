'use client';

import { useEffect, useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import todos from '@/routes/todos';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { toDateInputValue } from '@/lib/utils';

export interface TodoOption {
    id: number;
    title: string;
}

export interface TodoParentPreset {
    project?: TodoOption | null;
    goal?: TodoOption | null;
    learningItem?: TodoOption | null;
}

export interface TodoFormTodo {
    id: number;
    project_id: number | null;
    goal_id: number | null;
    learning_item_id: number | null;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    due_date: string;
}

export type TodoRedirectMode = 'back' | 'show' | 'parent';

interface TodoFormProps {
    mode: 'create' | 'edit';
    todo?: TodoFormTodo;
    preset?: TodoParentPreset;
    projects?: TodoOption[];
    goals?: TodoOption[];
    learningItems?: TodoOption[];
    optionsLoading?: boolean;
    optionsError?: boolean;
    redirectMode?: TodoRedirectMode;
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
    editorHeight?: number;
}

interface TodoFormValues {
    project_id: string;
    goal_id: string;
    learning_item_id: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    due_date: string;
}

function todayInputValue(): string {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

const statusOptions = [
    { value: 'todo', label: 'To Do' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
];

const priorityOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
];

function buildInitialValues(
    mode: 'create' | 'edit',
    todo?: TodoFormTodo,
    preset?: TodoParentPreset,
): TodoFormValues {
    if (mode === 'edit' && todo) {
        return {
            project_id: todo.project_id?.toString() ?? '',
            goal_id: todo.goal_id?.toString() ?? '',
            learning_item_id: todo.learning_item_id?.toString() ?? '',
            title: todo.title,
            description: todo.description ?? '',
            status: todo.status,
            priority: todo.priority,
            due_date: toDateInputValue(todo.due_date),
        };
    }

    return {
        project_id: preset?.project?.id.toString() ?? '',
        goal_id: preset?.goal?.id.toString() ?? '',
        learning_item_id: preset?.learningItem?.id.toString() ?? '',
        title: '',
        description: '',
        status: 'todo',
        priority: 'medium',
        due_date: todayInputValue(),
    };
}

function buildParentOptions(
    items: TodoOption[],
    fallback: TodoOption | null | undefined,
    emptyLabel: string,
) {
    const merged = [...items];

    if (fallback && !merged.some((item) => item.id === fallback.id)) {
        merged.unshift(fallback);
    }

    return [
        { value: '', label: emptyLabel },
        ...merged.map((item) => ({
            value: item.id.toString(),
            label: item.title,
        })),
    ];
}

export function TodoForm({
    mode,
    todo,
    preset,
    projects = [],
    goals = [],
    learningItems = [],
    optionsLoading = false,
    optionsError = false,
    redirectMode = 'parent',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 200,
}: TodoFormProps) {
    const [initial] = useState<TodoFormValues>(() =>
        buildInitialValues(mode, todo, preset),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<TodoFormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const projectOptions = buildParentOptions(
        projects,
        preset?.project,
        'No project',
    );
    const goalOptions = buildParentOptions(goals, preset?.goal, 'No goal');
    const learningItemOptions = buildParentOptions(
        learningItems,
        preset?.learningItem,
        'No learning item',
    );

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && todo) {
            put(todos.update(todo.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        const context =
            data.project_id !== ''
                ? 'project'
                : data.goal_id !== ''
                  ? 'goal'
                  : data.learning_item_id !== ''
                    ? 'learning_item'
                    : 'independent';

        transform((values) => ({
            ...values,
            context,
            redirect: redirectMode,
        }));

        post(todos.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    const actionsClassName = stickyActions
        ? 'sticky bottom-0 -mx-6 -mb-5 mt-auto flex justify-end gap-3 border-t border-outline-variant bg-surface px-6 py-4'
        : 'flex justify-end gap-3 border-t border-outline-variant pt-4';

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter todo title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Describe the task (optional)"
                height={editorHeight}
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <Select
                    label="Status"
                    value={data.status}
                    onChange={(event) => setData('status', event.target.value)}
                    options={statusOptions}
                    error={errors.status}
                    required
                />
                <Select
                    label="Priority"
                    value={data.priority}
                    onChange={(event) =>
                        setData('priority', event.target.value)
                    }
                    options={priorityOptions}
                    error={errors.priority}
                    required
                />
                <div className="sm:col-span-2">
                    <Input
                        label="Due Date"
                        type="date"
                        value={data.due_date}
                        onChange={(event) =>
                            setData('due_date', event.target.value)
                        }
                        error={errors.due_date}
                        required
                    />
                </div>
            </div>

            <div className="border-outline-variant space-y-3 border-t pt-4">
                <p className="text-label-large text-on-surface-variant">
                    Link to (optional)
                </p>
                {optionsLoading ? (
                    <p className="text-body-small text-on-surface-variant">
                        Loading projects, goals and learning items…
                    </p>
                ) : null}
                {optionsError ? (
                    <p className="text-body-small text-error">
                        Could not load link options. You can still save this
                        todo.
                    </p>
                ) : null}
                <Select
                    label="Project"
                    value={data.project_id}
                    onChange={(event) =>
                        setData('project_id', event.target.value)
                    }
                    options={projectOptions}
                    disabled={optionsLoading}
                />
                <Select
                    label="Goal"
                    value={data.goal_id}
                    onChange={(event) => setData('goal_id', event.target.value)}
                    options={goalOptions}
                    disabled={optionsLoading}
                />
                <Select
                    label="Learning Item"
                    value={data.learning_item_id}
                    onChange={(event) =>
                        setData('learning_item_id', event.target.value)
                    }
                    options={learningItemOptions}
                    disabled={optionsLoading}
                />
            </div>

            <div className={actionsClassName}>
                {onCancel ? (
                    <Button type="button" variant="ghost" onClick={onCancel}>
                        <ArrowLeft className="size-4" />
                        Cancel
                    </Button>
                ) : cancelHref ? (
                    <Button variant="ghost" as={Link} href={cancelHref}>
                        <ArrowLeft className="size-4" />
                        Cancel
                    </Button>
                ) : null}
                <Button type="submit" disabled={processing}>
                    <Save className="size-4" />
                    {processing
                        ? (processingLabel ?? 'Saving...')
                        : (submitLabel ??
                          (mode === 'edit' ? 'Save Changes' : 'Create Todo'))}
                </Button>
            </div>
        </form>
    );
}

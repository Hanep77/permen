'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import projects from '@/routes/projects';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';
import type { LookupOption } from '@/hooks/use-lookup-options';

export interface ProjectRecord {
    id: number;
    goal_id: number | null;
    title: string;
    description: string;
    status: string;
    start_date: string | null;
    target_date: string | null;
}

interface ProjectFormProps {
    mode: 'create' | 'edit';
    project?: ProjectRecord;
    goals?: LookupOption[];
    presetGoal?: LookupOption | null;
    redirectMode?: 'back' | 'show';
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
    editorHeight?: number;
    optionsLoading?: boolean;
    optionsError?: boolean;
}

interface FormValues {
    goal_id: string;
    title: string;
    description: string;
    status: string;
    start_date: string;
    target_date: string;
}

const statusOptions = [
    { value: 'draft', label: 'Draft' },
    { value: 'active', label: 'Active' },
    { value: 'completed', label: 'Completed' },
    { value: 'abandoned', label: 'Abandoned' },
];

function buildInitial(
    mode: 'create' | 'edit',
    project?: ProjectRecord,
    presetGoal?: LookupOption | null,
): FormValues {
    if (mode === 'edit' && project) {
        return {
            goal_id: project.goal_id?.toString() ?? '',
            title: project.title,
            description: project.description,
            status: project.status,
            start_date: toDateInputValue(project.start_date),
            target_date: toDateInputValue(project.target_date),
        };
    }

    return {
        goal_id: presetGoal?.id.toString() ?? '',
        title: '',
        description: '',
        status: 'draft',
        start_date: dateInputValueFromNow(0),
        target_date: dateInputValueFromNow(30),
    };
}

function buildGoalOptions(
    goals: LookupOption[],
    presetGoal: LookupOption | null | undefined,
) {
    const merged = [...goals];

    if (presetGoal && !merged.some((goal) => goal.id === presetGoal.id)) {
        merged.unshift(presetGoal);
    }

    return [
        { value: '', label: 'No goal' },
        ...merged.map((goal) => ({
            value: goal.id.toString(),
            label: goal.title,
        })),
    ];
}

export function ProjectForm({
    mode,
    project,
    goals = [],
    presetGoal,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 200,
    optionsLoading = false,
    optionsError = false,
}: ProjectFormProps) {
    const [initial] = useState<FormValues>(() =>
        buildInitial(mode, project, presetGoal),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && project) {
            put(projects.update(project.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        transform((values) => ({ ...values, redirect: redirectMode }));
        post(projects.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Select
                label="Goal (Optional)"
                value={data.goal_id}
                onChange={(event) => setData('goal_id', event.target.value)}
                options={buildGoalOptions(goals, presetGoal)}
                disabled={optionsLoading}
                error={errors.goal_id}
            />
            {optionsLoading ? (
                <p className="text-body-small text-on-surface-variant">
                    Loading goals…
                </p>
            ) : null}
            {optionsError ? (
                <p className="text-body-small text-error">
                    Could not load goals. You can still save this project.
                </p>
            ) : null}

            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter project title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Describe your project in detail"
                height={editorHeight}
                required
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
                <Input
                    label="Start Date"
                    type="date"
                    value={data.start_date}
                    onChange={(event) =>
                        setData('start_date', event.target.value)
                    }
                    error={errors.start_date}
                    required
                />
            </div>

            <Input
                label="Target Date"
                type="date"
                value={data.target_date}
                onChange={(event) => setData('target_date', event.target.value)}
                error={errors.target_date}
                required
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Project')
                }
                processingLabel={
                    processingLabel ??
                    (mode === 'edit' ? 'Saving...' : 'Creating...')
                }
                cancelHref={cancelHref}
                onCancel={onCancel}
                sticky={stickyActions}
            />
        </form>
    );
}

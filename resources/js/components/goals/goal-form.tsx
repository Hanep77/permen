'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import goals from '@/routes/goals';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';

export interface GoalRecord {
    id: number;
    title: string;
    description: string;
    status: string;
    start_date: string | null;
    target_date: string | null;
}

interface GoalFormProps {
    mode: 'create' | 'edit';
    goal?: GoalRecord;
    redirectMode?: 'back' | 'show';
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
    editorHeight?: number;
}

interface FormValues {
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

function buildInitial(mode: 'create' | 'edit', goal?: GoalRecord): FormValues {
    if (mode === 'edit' && goal) {
        return {
            title: goal.title,
            description: goal.description,
            status: goal.status,
            start_date: toDateInputValue(goal.start_date),
            target_date: toDateInputValue(goal.target_date),
        };
    }

    return {
        title: '',
        description: '',
        status: 'draft',
        start_date: dateInputValueFromNow(0),
        target_date: dateInputValueFromNow(30),
    };
}

export function GoalForm({
    mode,
    goal,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 200,
}: GoalFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, goal));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && goal) {
            put(goals.update(goal.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        transform((values) => ({ ...values, redirect: redirectMode }));
        post(goals.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter goal title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Describe your goal in detail"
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
                    (mode === 'edit' ? 'Save Changes' : 'Create Goal')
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

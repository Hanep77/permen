'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import learningItems from '@/routes/learning-items';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';
import type { LookupOption } from '@/hooks/use-lookup-options';

export interface LearningItemRecord {
    id: number;
    goal_id: number | null;
    title: string;
    description: string;
    type: string;
    start_at: string;
    completed_at?: string | null;
}

interface LearningItemFormProps {
    mode: 'create' | 'edit';
    learningItem?: LearningItemRecord;
    goals?: LookupOption[];
    presetGoal?: LookupOption | null;
    redirectMode?: 'back' | 'show' | 'parent';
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
    type: string;
    start_at: string;
    completed_at: string;
}

const typeOptions = [
    { value: 'book', label: 'Book' },
    { value: 'course', label: 'Course' },
    { value: 'tutorial', label: 'Tutorial' },
    { value: 'paper', label: 'Paper' },
    { value: 'article', label: 'Article' },
    { value: 'video', label: 'Video' },
    { value: 'documentation', label: 'Documentation' },
    { value: 'website', label: 'Website' },
    { value: 'other', label: 'Other' },
];

function buildInitial(
    mode: 'create' | 'edit',
    learningItem?: LearningItemRecord,
    presetGoal?: LookupOption | null,
): FormValues {
    if (mode === 'edit' && learningItem) {
        return {
            goal_id: learningItem.goal_id?.toString() ?? '',
            title: learningItem.title,
            description: learningItem.description,
            type: learningItem.type,
            start_at: toDateInputValue(learningItem.start_at),
            completed_at: toDateInputValue(learningItem.completed_at),
        };
    }

    return {
        goal_id: presetGoal?.id.toString() ?? '',
        title: '',
        description: '',
        type: 'article',
        start_at: dateInputValueFromNow(0),
        completed_at: '',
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

export function LearningItemForm({
    mode,
    learningItem,
    goals = [],
    presetGoal,
    redirectMode = 'parent',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
    optionsLoading = false,
    optionsError = false,
}: LearningItemFormProps) {
    const [initial] = useState<FormValues>(() =>
        buildInitial(mode, learningItem, presetGoal),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && learningItem) {
            put(learningItems.update(learningItem.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        const context = data.goal_id !== '' ? 'goal' : 'independent';

        transform((values) => ({ ...values, context, redirect: redirectMode }));
        post(learningItems.store().url, {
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
                    Could not load goals. You can still save this learning item.
                </p>
            ) : null}

            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Describe what you're learning"
                height={editorHeight}
                required
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <Select
                    label="Type"
                    value={data.type}
                    onChange={(event) => setData('type', event.target.value)}
                    options={typeOptions}
                    error={errors.type}
                    required
                />
                <Input
                    label="Start Date"
                    type="date"
                    value={data.start_at}
                    onChange={(event) =>
                        setData('start_at', event.target.value)
                    }
                    error={errors.start_at}
                    required
                />
            </div>

            <Input
                label="Completed Date (Optional)"
                type="date"
                value={data.completed_at}
                onChange={(event) =>
                    setData('completed_at', event.target.value)
                }
                error={errors.completed_at}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Learning Item')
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

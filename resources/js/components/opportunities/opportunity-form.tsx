'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import opportunities from '@/routes/opportunities';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';
import type { LookupOption } from '@/hooks/use-lookup-options';

export interface OpportunityRecord {
    id: number;
    goal_id: number | null;
    title: string;
    description: string;
    status: string;
    source: string;
    priority: string;
    estimated_value: string;
    next_action: string;
    due_date: string;
}

interface OpportunityFormProps {
    mode: 'create' | 'edit';
    opportunity?: OpportunityRecord;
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
    status: string;
    source: string;
    priority: string;
    estimated_value: string;
    next_action: string;
    due_date: string;
}

const statusOptions = [
    { value: 'new', label: 'New' },
    { value: 'considering', label: 'Considering' },
    { value: 'persuing', label: 'Pursuing' },
    { value: 'won', label: 'Won' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'expired', label: 'Expired' },
];

const priorityOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
];

const estimatedValueOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
];

function buildInitial(
    mode: 'create' | 'edit',
    opportunity?: OpportunityRecord,
    presetGoal?: LookupOption | null,
): FormValues {
    if (mode === 'edit' && opportunity) {
        return {
            goal_id: opportunity.goal_id?.toString() ?? '',
            title: opportunity.title,
            description: opportunity.description,
            status: opportunity.status,
            source: opportunity.source,
            priority: opportunity.priority,
            estimated_value: opportunity.estimated_value,
            next_action: opportunity.next_action,
            due_date: toDateInputValue(opportunity.due_date),
        };
    }

    return {
        goal_id: presetGoal?.id.toString() ?? '',
        title: '',
        description: '',
        status: 'new',
        source: '',
        priority: 'medium',
        estimated_value: 'medium',
        next_action: '',
        due_date: dateInputValueFromNow(7),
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

export function OpportunityForm({
    mode,
    opportunity,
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
}: OpportunityFormProps) {
    const [initial] = useState<FormValues>(() =>
        buildInitial(mode, opportunity, presetGoal),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && opportunity) {
            put(opportunities.update(opportunity.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        const context = data.goal_id !== '' ? 'goal' : 'independent';

        transform((values) => ({ ...values, context, redirect: redirectMode }));
        post(opportunities.store().url, {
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
                    Could not load goals. You can still save this opportunity.
                </p>
            ) : null}

            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter opportunity title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Describe the opportunity"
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
                    label="Source"
                    value={data.source}
                    onChange={(event) => setData('source', event.target.value)}
                    error={errors.source}
                    placeholder="Where did this come from?"
                    required
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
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
                <Select
                    label="Estimated Value"
                    value={data.estimated_value}
                    onChange={(event) =>
                        setData('estimated_value', event.target.value)
                    }
                    options={estimatedValueOptions}
                    error={errors.estimated_value}
                    required
                />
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

            <MarkdownEditor
                label="Next Action"
                value={data.next_action}
                onChange={(value) => setData('next_action', value)}
                error={errors.next_action}
                placeholder="What's the next step?"
                height={editorHeight}
                required
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Opportunity')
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

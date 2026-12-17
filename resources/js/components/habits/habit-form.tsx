'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import habits from '@/routes/habits';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';

export interface HabitRecord {
    id: number;
    title: string;
    description: string | null;
    frequency: string;
    status: string;
    start_date: string;
}

interface HabitFormProps {
    mode: 'create' | 'edit';
    habit?: HabitRecord;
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
    frequency: string;
    status: string;
    start_date: string;
}

const frequencyOptions = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
];

const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'archived', label: 'Archived' },
];

function buildInitial(
    mode: 'create' | 'edit',
    habit?: HabitRecord,
): FormValues {
    if (mode === 'edit' && habit) {
        return {
            title: habit.title,
            description: habit.description ?? '',
            frequency: habit.frequency,
            status: habit.status,
            start_date: toDateInputValue(habit.start_date),
        };
    }

    return {
        title: '',
        description: '',
        frequency: 'daily',
        status: 'active',
        start_date: dateInputValueFromNow(0),
    };
}

export function HabitForm({
    mode,
    habit,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
}: HabitFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, habit));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && habit) {
            put(habits.update(habit.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        transform((values) => ({
            ...values,
            description: values.description === '' ? null : values.description,
            redirect: redirectMode,
        }));
        post(habits.store().url, {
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
                placeholder="e.g. Meditate for 10 minutes"
                maxLength={100}
                required
            />

            <div className="grid gap-4 sm:grid-cols-3">
                <Select
                    label="Frequency"
                    value={data.frequency}
                    onChange={(event) =>
                        setData('frequency', event.target.value)
                    }
                    options={frequencyOptions}
                    error={errors.frequency}
                    required
                />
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

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Why does this habit matter? (optional)"
                height={editorHeight}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Habit')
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

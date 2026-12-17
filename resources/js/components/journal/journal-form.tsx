'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import journal from '@/routes/journal';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';

export interface JournalEntryRecord {
    id: number;
    entry_date: string;
    title: string;
    content: string;
    mood: string | null;
}

interface JournalFormProps {
    mode: 'create' | 'edit';
    entry?: JournalEntryRecord;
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
    entry_date: string;
    title: string;
    content: string;
    mood: string;
}

const moodOptions = [
    { value: '', label: 'No mood' },
    { value: 'great', label: 'Great' },
    { value: 'good', label: 'Good' },
    { value: 'neutral', label: 'Neutral' },
    { value: 'low', label: 'Low' },
    { value: 'bad', label: 'Bad' },
];

function buildInitial(
    mode: 'create' | 'edit',
    entry?: JournalEntryRecord,
): FormValues {
    if (mode === 'edit' && entry) {
        return {
            entry_date: toDateInputValue(entry.entry_date),
            title: entry.title,
            content: entry.content,
            mood: entry.mood ?? '',
        };
    }

    return {
        entry_date: dateInputValueFromNow(0),
        title: '',
        content: '',
        mood: '',
    };
}

export function JournalForm({
    mode,
    entry,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 320,
}: JournalFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, entry));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        transform((values) => ({
            ...values,
            mood: values.mood === '' ? null : values.mood,
            ...(mode === 'create' ? { redirect: redirectMode } : {}),
        }));

        if (mode === 'edit' && entry) {
            put(journal.update(entry.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        post(journal.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Entry Date"
                    type="date"
                    value={data.entry_date}
                    onChange={(event) =>
                        setData('entry_date', event.target.value)
                    }
                    error={errors.entry_date}
                    required
                />
                <Select
                    label="Mood"
                    value={data.mood}
                    onChange={(event) => setData('mood', event.target.value)}
                    options={moodOptions}
                    error={errors.mood}
                />
            </div>

            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter entry title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Content"
                value={data.content}
                onChange={(value) => setData('content', value)}
                error={errors.content}
                placeholder="Write your thoughts for the day…"
                height={editorHeight}
                required
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Entry')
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

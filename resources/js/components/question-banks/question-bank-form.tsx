'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import questionBanks from '@/routes/question-banks';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { FormActions } from '@/components/ui/form-actions';

export interface QuestionBankRecord {
    id: number;
    title: string;
    description: string | null;
}

interface QuestionBankFormProps {
    mode: 'create' | 'edit';
    questionBank?: QuestionBankRecord;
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
}

function buildInitial(
    mode: 'create' | 'edit',
    questionBank?: QuestionBankRecord,
): FormValues {
    if (mode === 'edit' && questionBank) {
        return {
            title: questionBank.title,
            description: questionBank.description ?? '',
        };
    }

    return {
        title: '',
        description: '',
    };
}

export function QuestionBankForm({
    mode,
    questionBank,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
}: QuestionBankFormProps) {
    const [initial] = useState<FormValues>(() =>
        buildInitial(mode, questionBank),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && questionBank) {
            put(questionBanks.update(questionBank.id).url, {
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
        post(questionBanks.store().url, {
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
                placeholder="e.g. Laravel Fundamentals"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="What does this question bank cover? (optional)"
                height={editorHeight}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Question Bank')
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

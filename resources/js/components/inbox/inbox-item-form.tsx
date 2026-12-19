'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import inbox from '@/routes/inbox';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { FormActions } from '@/components/ui/form-actions';

export interface InboxItemRecord {
    id: number;
    title: string;
    content: string | null;
    status: string;
}

interface InboxItemFormProps {
    mode: 'create' | 'edit';
    item?: InboxItemRecord;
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
    content: string;
}

function buildInitial(
    mode: 'create' | 'edit',
    item?: InboxItemRecord,
): FormValues {
    if (mode === 'edit' && item) {
        return {
            title: item.title,
            content: item.content ?? '',
        };
    }

    return {
        title: '',
        content: '',
    };
}

export function InboxItemForm({
    mode,
    item,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
}: InboxItemFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, item));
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
            content: values.content === '' ? null : values.content,
            ...(mode === 'create' ? { redirect: redirectMode } : {}),
        }));

        if (mode === 'edit' && item) {
            put(inbox.items.update(item.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        post(inbox.items.store().url, {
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
                placeholder="What's on your mind?"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Details"
                value={data.content}
                onChange={(value) => setData('content', value)}
                error={errors.content}
                placeholder="Add details, links, or context... (optional)"
                height={editorHeight}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Capture Item')
                }
                processingLabel={
                    processingLabel ??
                    (mode === 'edit' ? 'Saving...' : 'Capturing...')
                }
                cancelHref={cancelHref}
                onCancel={onCancel}
                sticky={stickyActions}
            />
        </form>
    );
}

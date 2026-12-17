'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import events from '@/routes/events';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { FormActions } from '@/components/ui/form-actions';
import {
    dateTimeInputValueFromNow,
    localDateTimeInputToIso,
    toDateTimeInputValue,
} from '@/lib/utils';

export interface EventRecord {
    id: number;
    title: string;
    description: string | null;
    location: string | null;
    url: string | null;
    starts_at: string;
    ends_at: string | null;
    all_day: boolean;
}

interface EventFormProps {
    mode: 'create' | 'edit';
    event?: EventRecord;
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
    location: string;
    url: string;
    starts_at: string;
    ends_at: string;
    all_day: boolean;
}

function buildInitial(
    mode: 'create' | 'edit',
    event?: EventRecord,
): FormValues {
    if (mode === 'edit' && event) {
        return {
            title: event.title,
            description: event.description ?? '',
            location: event.location ?? '',
            url: event.url ?? '',
            starts_at: toDateTimeInputValue(event.starts_at),
            ends_at: toDateTimeInputValue(event.ends_at),
            all_day: Boolean(event.all_day),
        };
    }

    return {
        title: '',
        description: '',
        location: '',
        url: '',
        starts_at: dateTimeInputValueFromNow(1, 18),
        ends_at: dateTimeInputValueFromNow(1, 19),
        all_day: false,
    };
}

function normalizePayload(values: FormValues) {
    return {
        ...values,
        description: values.description === '' ? null : values.description,
        location: values.location.trim() === '' ? null : values.location,
        url: values.url.trim() === '' ? null : values.url,
        starts_at: values.all_day
            ? `${values.starts_at.slice(0, 10)}T00:00:00`
            : localDateTimeInputToIso(values.starts_at),
        ends_at:
            values.ends_at === ''
                ? null
                : values.all_day
                  ? `${values.ends_at.slice(0, 10)}T23:59:59`
                  : localDateTimeInputToIso(values.ends_at),
    };
}

export function EventForm({
    mode,
    event,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
}: EventFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, event));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (submitEvent: React.FormEvent) => {
        submitEvent.preventDefault();

        if (mode === 'edit' && event) {
            transform((values) => normalizePayload(values));
            put(events.update(event.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        transform((values) => ({
            ...normalizePayload(values),
            redirect: redirectMode,
        }));
        post(events.store().url, {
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
                placeholder="Enter event title"
                maxLength={100}
                required
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Location"
                    value={data.location}
                    onChange={(event) =>
                        setData('location', event.target.value)
                    }
                    error={errors.location}
                    placeholder="Optional location"
                />
                <Input
                    label="Link"
                    type="url"
                    value={data.url}
                    onChange={(event) => setData('url', event.target.value)}
                    error={errors.url}
                    placeholder="https://example.com"
                />
            </div>

            <label className="text-body-medium text-on-surface flex cursor-pointer items-center gap-2">
                <input
                    type="checkbox"
                    checked={data.all_day}
                    onChange={(event) =>
                        setData('all_day', event.target.checked)
                    }
                    className="accent-primary size-4"
                />
                All day
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
                {data.all_day ? (
                    <>
                        <Input
                            label="Start Date"
                            type="date"
                            value={data.starts_at.slice(0, 10)}
                            onChange={(event) =>
                                setData(
                                    'starts_at',
                                    event.target.value === ''
                                        ? ''
                                        : `${event.target.value}T00:00`,
                                )
                            }
                            error={errors.starts_at}
                            required
                        />
                        <Input
                            label="End Date (Optional)"
                            type="date"
                            value={data.ends_at.slice(0, 10)}
                            onChange={(event) =>
                                setData(
                                    'ends_at',
                                    event.target.value === ''
                                        ? ''
                                        : `${event.target.value}T23:59`,
                                )
                            }
                            error={errors.ends_at}
                        />
                    </>
                ) : (
                    <>
                        <Input
                            label="Starts At"
                            type="datetime-local"
                            value={data.starts_at.slice(0, 16)}
                            onChange={(event) =>
                                setData('starts_at', event.target.value)
                            }
                            error={errors.starts_at}
                            required
                        />
                        <Input
                            label="Ends At (Optional)"
                            type="datetime-local"
                            value={data.ends_at.slice(0, 16)}
                            onChange={(event) =>
                                setData('ends_at', event.target.value)
                            }
                            error={errors.ends_at}
                        />
                    </>
                )}
            </div>

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Add details about this event (optional)"
                height={editorHeight}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Event')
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

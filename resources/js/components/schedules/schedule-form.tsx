'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import schedules from '@/routes/schedules';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import {
    dateTimeInputValueFromNow,
    localDateTimeInputToIso,
    toDateTimeInputValue,
} from '@/lib/utils';

export interface ScheduleRecord {
    id: number;
    title: string;
    description: string | null;
    location: string | null;
    starts_at: string;
    ends_at: string | null;
    all_day: boolean;
    recurrence: string;
}

interface ScheduleFormProps {
    mode: 'create' | 'edit';
    schedule?: ScheduleRecord;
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
    starts_at: string;
    ends_at: string;
    all_day: boolean;
    recurrence: string;
}

const recurrenceOptions = [
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
];

function buildInitial(
    mode: 'create' | 'edit',
    schedule?: ScheduleRecord,
): FormValues {
    if (mode === 'edit' && schedule) {
        return {
            title: schedule.title,
            description: schedule.description ?? '',
            location: schedule.location ?? '',
            starts_at: toDateTimeInputValue(schedule.starts_at),
            ends_at: toDateTimeInputValue(schedule.ends_at),
            all_day: Boolean(schedule.all_day),
            recurrence: schedule.recurrence,
        };
    }

    return {
        title: '',
        description: '',
        location: '',
        starts_at: dateTimeInputValueFromNow(1, 9),
        ends_at: dateTimeInputValueFromNow(1, 10),
        all_day: false,
        recurrence: 'none',
    };
}

function normalizePayload(values: FormValues) {
    return {
        ...values,
        description: values.description === '' ? null : values.description,
        location: values.location.trim() === '' ? null : values.location,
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

export function ScheduleForm({
    mode,
    schedule,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
}: ScheduleFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, schedule));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && schedule) {
            transform((values) => normalizePayload(values));
            put(schedules.update(schedule.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        transform((values) => ({
            ...normalizePayload(values),
            redirect: redirectMode,
        }));
        post(schedules.store().url, {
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
                placeholder="Enter schedule title"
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
                <Select
                    label="Recurrence"
                    value={data.recurrence}
                    onChange={(event) =>
                        setData('recurrence', event.target.value)
                    }
                    options={recurrenceOptions}
                    error={errors.recurrence}
                    required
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
                placeholder="Add details about this schedule (optional)"
                height={editorHeight}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Schedule')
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

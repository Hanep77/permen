'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import schedules from '@/routes/schedules';
import { DateTime24Input } from '@/components/ui/date-time-24-input';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import {
    cn,
    dateTimeInputValueFromNow,
    localDateTimeInputToIso,
    toDateInputValue,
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
    recurrence_interval: number | null;
    recurrence_days: number[] | null;
    recurrence_month_day: number | null;
    recurrence_ends_at: string | null;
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
    recurrence_interval: string;
    recurrence_days: number[];
    recurrence_month_day: string;
    recurrence_ends_at: string;
}

const recurrenceOptions = [
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
];

const weekdayOptions = [
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' },
    { value: 7, label: 'Sun' },
];

const monthDayOptions = [
    { value: '', label: 'Same day as start date' },
    { value: '-1', label: 'Last day of month' },
    ...Array.from({ length: 31 }, (_, index) => ({
        value: String(index + 1),
        label: `Day ${index + 1}`,
    })),
];

function weekdayFromDate(value: string): number {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    const date = new Date(year, (month ?? 1) - 1, day ?? 1);
    const weekday = date.getDay();

    return weekday === 0 ? 7 : weekday;
}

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
            recurrence_interval: String(schedule.recurrence_interval ?? 1),
            recurrence_days: Array.isArray(schedule.recurrence_days)
                ? schedule.recurrence_days.map(Number)
                : [],
            recurrence_month_day:
                schedule.recurrence_month_day !== null &&
                schedule.recurrence_month_day !== undefined
                    ? String(schedule.recurrence_month_day)
                    : '',
            recurrence_ends_at: toDateInputValue(schedule.recurrence_ends_at),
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
        recurrence_interval: '1',
        recurrence_days: [],
        recurrence_month_day: '',
        recurrence_ends_at: '',
    };
}

function normalizePayload(values: FormValues) {
    const recurrenceDays =
        values.recurrence === 'weekly'
            ? values.recurrence_days.length > 0
                ? [...values.recurrence_days].sort((a, b) => a - b)
                : [weekdayFromDate(values.starts_at)]
            : null;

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
        recurrence_interval: Math.max(
            1,
            Number(values.recurrence_interval || '1'),
        ),
        recurrence_days: recurrenceDays,
        recurrence_month_day:
            values.recurrence === 'monthly' &&
            values.recurrence_month_day !== ''
                ? Number(values.recurrence_month_day)
                : null,
        recurrence_ends_at:
            values.recurrence === 'none' || values.recurrence_ends_at === ''
                ? null
                : values.recurrence_ends_at,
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

    const handleRecurrenceChange = (value: string) => {
        setData('recurrence', value);

        if (value === 'weekly' && data.recurrence_days.length === 0) {
            setData('recurrence_days', [weekdayFromDate(data.starts_at)]);
        }

        if (value === 'none') {
            setData('recurrence_interval', '1');
            setData('recurrence_days', []);
            setData('recurrence_month_day', '');
            setData('recurrence_ends_at', '');
        }
    };

    const toggleWeekday = (day: number) => {
        setData(
            'recurrence_days',
            data.recurrence_days.includes(day)
                ? data.recurrence_days.filter((value) => value !== day)
                : [...data.recurrence_days, day].sort((a, b) => a - b),
        );
    };

    const intervalUnit =
        data.recurrence === 'daily'
            ? 'days'
            : data.recurrence === 'weekly'
              ? 'weeks'
              : 'months';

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
                        handleRecurrenceChange(event.target.value)
                    }
                    options={recurrenceOptions}
                    error={errors.recurrence}
                    required
                />
            </div>

            {data.recurrence !== 'none' ? (
                <div className="border-outline-variant space-y-4 rounded-md border p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label={`Repeat every (${intervalUnit})`}
                            type="number"
                            min={1}
                            max={52}
                            value={data.recurrence_interval}
                            onChange={(event) =>
                                setData(
                                    'recurrence_interval',
                                    event.target.value,
                                )
                            }
                            error={errors.recurrence_interval}
                            required
                        />
                        {data.recurrence === 'monthly' ? (
                            <Select
                                label="Monthly on"
                                value={data.recurrence_month_day}
                                onChange={(event) =>
                                    setData(
                                        'recurrence_month_day',
                                        event.target.value,
                                    )
                                }
                                options={monthDayOptions}
                                error={errors.recurrence_month_day}
                            />
                        ) : null}
                    </div>

                    {data.recurrence === 'weekly' ? (
                        <div className="space-y-1.5">
                            <p className="text-label-medium text-on-surface-variant">
                                Repeat on
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {weekdayOptions.map((day) => {
                                    const isSelected =
                                        data.recurrence_days.includes(
                                            day.value,
                                        );

                                    return (
                                        <label
                                            key={day.value}
                                            className={cn(
                                                'text-label-medium inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors',
                                                isSelected
                                                    ? 'border-primary bg-primary-container text-on-primary-container'
                                                    : 'border-outline-variant text-on-surface-variant hover:bg-on-surface/5',
                                            )}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() =>
                                                    toggleWeekday(day.value)
                                                }
                                                className="accent-primary size-3.5"
                                            />
                                            {day.label}
                                        </label>
                                    );
                                })}
                            </div>
                            {errors.recurrence_days ? (
                                <p
                                    className="text-body-small text-error"
                                    role="alert"
                                >
                                    {errors.recurrence_days}
                                </p>
                            ) : null}
                        </div>
                    ) : null}

                    <Input
                        label="Repeat until (optional)"
                        type="date"
                        value={data.recurrence_ends_at}
                        min={data.starts_at.slice(0, 10)}
                        onChange={(event) =>
                            setData('recurrence_ends_at', event.target.value)
                        }
                        error={errors.recurrence_ends_at}
                    />
                </div>
            ) : null}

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

            <div className="grid gap-4">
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
                        <DateTime24Input
                            label="Starts At"
                            value={data.starts_at}
                            onChange={(value) => setData('starts_at', value)}
                            error={errors.starts_at}
                            required
                        />
                        <DateTime24Input
                            label="Ends At (Optional)"
                            value={data.ends_at}
                            onChange={(value) => setData('ends_at', value)}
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

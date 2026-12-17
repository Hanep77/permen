'use client';

import { cn, dateInputValueFromNow } from '@/lib/utils';

export interface DateTime24InputProps {
    label?: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    hint?: string;
    required?: boolean;
    id?: string;
    disabled?: boolean;
    className?: string;
}

const hours = Array.from({ length: 24 }, (_, index) =>
    String(index).padStart(2, '0'),
);
const minutes = Array.from({ length: 60 }, (_, index) =>
    String(index).padStart(2, '0'),
);

const fieldClassName =
    'flex h-12 w-full rounded-xs border border-outline bg-transparent px-3 text-body-large text-on-surface transition outline-none hover:border-on-surface focus:border-2 focus:border-primary disabled:cursor-not-allowed disabled:border-on-surface/20 disabled:bg-on-surface/5 disabled:text-on-surface/40';

export function DateTime24Input({
    label,
    value,
    onChange,
    error,
    hint,
    required,
    id,
    disabled,
    className,
}: DateTime24InputProps) {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    const [datePart = '', timePart = ''] = value.split('T');
    const [hourPart = '', minutePart = ''] = timePart.split(':');
    const hour = hourPart ? hourPart.padStart(2, '0') : '09';
    const minute = minutePart ? minutePart.padStart(2, '0') : '00';

    const updateDate = (nextDate: string) => {
        if (nextDate === '') {
            onChange('');

            return;
        }

        onChange(`${nextDate}T${hour}:${minute}`);
    };

    const updateTime = (nextHour: string, nextMinute: string) => {
        const baseDate = datePart || dateInputValueFromNow(0);

        onChange(`${baseDate}T${nextHour}:${nextMinute}`);
    };

    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="text-label-medium text-on-surface-variant block"
                >
                    {label}
                    {required && <span className="text-error ml-0.5">*</span>}
                </label>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                    id={inputId}
                    type="date"
                    value={datePart}
                    onChange={(event) => updateDate(event.target.value)}
                    required={required}
                    disabled={disabled}
                    aria-invalid={error ? 'true' : 'false'}
                    aria-describedby={
                        error
                            ? `${inputId}-error`
                            : hint
                              ? `${inputId}-hint`
                              : undefined
                    }
                    className={cn(
                        fieldClassName,
                        'min-w-0 flex-1 px-4',
                        error &&
                            'border-error focus:border-error hover:border-error',
                    )}
                />
                <div className="flex shrink-0 items-center gap-1.5">
                    <select
                        aria-label="Hour (24-hour)"
                        value={hour}
                        onChange={(event) =>
                            updateTime(event.target.value, minute)
                        }
                        disabled={disabled}
                        className={cn(
                            fieldClassName,
                            'w-[4.75rem]',
                            error &&
                                'border-error focus:border-error hover:border-error',
                        )}
                    >
                        {hours.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                    <span className="text-body-large text-on-surface font-medium">
                        :
                    </span>
                    <select
                        aria-label="Minute"
                        value={minute}
                        onChange={(event) =>
                            updateTime(hour, event.target.value)
                        }
                        disabled={disabled}
                        className={cn(
                            fieldClassName,
                            'w-[4.75rem]',
                            error &&
                                'border-error focus:border-error hover:border-error',
                        )}
                    >
                        {minutes.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            {error && (
                <p
                    id={`${inputId}-error`}
                    className="text-body-small text-error"
                    role="alert"
                >
                    {error}
                </p>
            )}
            {hint && !error && (
                <p
                    id={`${inputId}-hint`}
                    className="text-body-small text-on-surface-variant"
                >
                    {hint}
                </p>
            )}
        </div>
    );
}

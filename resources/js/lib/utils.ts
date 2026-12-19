import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(path: string | { url: string }): string {
    return typeof path === 'string' ? path : path.url;
}

/**
 * Normalize a server datetime value for `<input type="date">`,
 * which only accepts `YYYY-MM-DD`. Eloquent datetime/date casts
 * serialize as full ISO strings (e.g. `2026-10-05T00:00:00.000000Z`),
 * which the input would reject and render empty.
 */
export function toDateInputValue(value: string | null | undefined): string {
    if (!value) {
        return '';
    }
    return value.slice(0, 10);
}

export function dateInputValueFromNow(days = 0): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

function parseDateOnly(value: string): Date {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);

    return new Date(year, (month ?? 1) - 1, day ?? 1);
}

function padNumber(value: number): string {
    return String(value).padStart(2, '0');
}

export function formatCurrencyValue(
    value: string | number | null | undefined,
): string {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateOnlyValue(
    value: string | null | undefined,
    options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    },
): string {
    if (!value) {
        return '';
    }

    return parseDateOnly(value).toLocaleDateString(undefined, options);
}

export function toDateTimeInputValue(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value.slice(0, 16);
    }

    return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}T${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
}

export function localDateTimeInputToIso(value: string): string {
    if (value === '') {
        return '';
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

export function dateTimeInputValueFromNow(
    days = 0,
    hour = 9,
    minute = 0,
): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, minute, 0, 0);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}T${hours}:${minutes}`;
}

export function formatTimeValue(
    value: Date | string | null | undefined,
    includeSeconds = false,
): string {
    if (!value) {
        return '';
    }

    const date = typeof value === 'string' ? new Date(value) : value;

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    const time = `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;

    return includeSeconds ? `${time}:${padNumber(date.getSeconds())}` : time;
}

export function formatDateTimeValue(
    value: string | null | undefined,
    allDay = false,
): string {
    if (!value) {
        return '';
    }

    if (allDay) {
        return formatDateOnlyValue(value, {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    }

    const date = new Date(value);
    const datePart = date.toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });

    return `${datePart}, ${formatTimeValue(date)}`;
}

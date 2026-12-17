'use client';

import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { Check, Loader2 } from 'lucide-react';
import habits from '@/routes/habits';
import { cn } from '@/lib/utils';

export function HabitCheckButton({
    habitId,
    checked,
    date,
    size = 'md',
    className,
}: {
    habitId: number;
    checked: boolean;
    date?: string;
    size?: 'sm' | 'md';
    className?: string;
}) {
    const [current, setCurrent] = useState(checked);
    const [pending, setPending] = useState(false);

    useEffect(() => {
        setCurrent(checked);
    }, [checked]);

    const toggle = () => {
        if (pending) {
            return;
        }

        const previous = current;
        const next = !current;
        setCurrent(next);
        setPending(true);

        router.post(habits.checkIns(habitId).url, date ? { date } : {}, {
            preserveScroll: true,
            preserveState: true,
            onError: () => setCurrent(previous),
            onFinish: () => setPending(false),
        });
    };

    return (
        <button
            type="button"
            onClick={(event) => {
                event.stopPropagation();
                toggle();
            }}
            disabled={pending}
            aria-pressed={current}
            aria-label={current ? 'Remove check-in' : 'Check in'}
            title={current ? 'Remove check-in' : 'Check in'}
            className={cn(
                'focus-visible:ring-primary focus-visible:ring-offset-surface flex shrink-0 items-center justify-center rounded-full border-2 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait',
                size === 'md' ? 'size-7' : 'size-6',
                current
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline hover:border-primary hover:bg-primary/8',
                className,
            )}
        >
            {pending ? (
                <Loader2
                    className={cn(
                        'text-on-surface-variant animate-spin',
                        size === 'md' ? 'size-4' : 'size-3.5',
                    )}
                />
            ) : current ? (
                <Check
                    className={size === 'md' ? 'size-4' : 'size-3.5'}
                    strokeWidth={3}
                />
            ) : null}
        </button>
    );
}

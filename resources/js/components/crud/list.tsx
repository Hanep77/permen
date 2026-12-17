'use client';

import { Link, router } from '@inertiajs/react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatLabel } from './status';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

export function StatusBadge({
    value,
    variants,
    fallback = 'secondary',
}: {
    value: string;
    variants: Record<string, BadgeVariant>;
    fallback?: BadgeVariant;
}) {
    return (
        <Badge variant={variants[value] ?? fallback}>
            {formatLabel(value)}
        </Badge>
    );
}

export function CrudList({ children }: { children: React.ReactNode }) {
    return (
        <div className="divide-outline-variant bg-surface divide-y overflow-hidden rounded-md">
            {children}
        </div>
    );
}

export function CrudListItem({
    href,
    rowHref,
    children,
}: {
    href?: string;
    rowHref?: string;
    children: React.ReactNode;
}) {
    const className = cn(
        'hover:bg-on-surface/5 focus:bg-on-surface/8 flex items-center justify-between gap-4 px-4 py-3 transition-colors sm:px-6',
    );

    if (href) {
        return (
            <Link href={href} className={className}>
                <div className="min-w-0 flex-1">{children}</div>
            </Link>
        );
    }

    return (
        <div
            className={cn(rowHref && 'cursor-pointer', className)}
            onClick={
                rowHref
                    ? (event) => {
                          if (
                              (event.target as HTMLElement).closest(
                                  'a, button, input',
                              )
                          ) {
                              return;
                          }

                          router.visit(rowHref);
                      }
                    : undefined
            }
        >
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    );
}

export function ItemTitle({ children }: { children: React.ReactNode }) {
    return (
        <h3 className="text-body-large text-on-surface truncate">{children}</h3>
    );
}

export function ItemDescription({ children }: { children: React.ReactNode }) {
    return (
        <p className="text-body-medium text-on-surface-variant mt-0.5 line-clamp-1">
            {children}
        </p>
    );
}

export function ItemMeta({ children }: { children: React.ReactNode }) {
    return (
        <div className="text-body-small text-on-surface-variant mt-1.5 flex flex-wrap items-center gap-2">
            {children}
        </div>
    );
}

const relatedTones = {
    emerald: 'text-primary hover:underline',
    blue: 'text-secondary hover:underline',
    purple: 'text-tertiary hover:underline',
} as const;

export function RelatedLink({
    href,
    tone = 'emerald',
    children,
    onClick,
}: {
    href: string;
    tone?: keyof typeof relatedTones;
    children: React.ReactNode;
    onClick?: (e: React.MouseEvent) => void;
}) {
    return (
        <Link
            href={href}
            onClick={(e) => {
                e.stopPropagation();
                onClick?.(e);
            }}
            className={cn(
                'text-body-small rounded-xs px-1 font-medium',
                relatedTones[tone],
            )}
        >
            {children}
        </Link>
    );
}

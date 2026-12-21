import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type Props = ComponentProps<typeof Link>;

export default function TextLink({
    className = '',
    children,
    ...props
}: Props) {
    return (
        <Link
            className={cn(
                'text-primary decoration-primary/40 hover:bg-primary/8 rounded-xs underline underline-offset-4 transition-colors duration-200 ease-out hover:decoration-current',
                className,
            )}
            {...props}
        >
            {children}
        </Link>
    );
}

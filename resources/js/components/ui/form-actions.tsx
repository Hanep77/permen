"use client";

import { Link } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FormActionsProps {
    processing: boolean;
    submitLabel?: string;
    processingLabel?: string;
    cancelHref?: string;
    onCancel?: () => void;
    sticky?: boolean;
}

export function FormActions({
    processing,
    submitLabel = 'Save',
    processingLabel = 'Saving...',
    cancelHref,
    onCancel,
    sticky = false,
}: FormActionsProps) {
    return (
        <div
            className={cn(
                'flex justify-end gap-3 border-t border-outline-variant pt-4',
                sticky &&
                    'bg-surface sticky bottom-0 -mx-6 -mb-5 mt-auto px-6 py-4',
            )}
        >
            {onCancel ? (
                <Button type="button" variant="ghost" onClick={onCancel}>
                    <ArrowLeft className="size-4" />
                    Cancel
                </Button>
            ) : cancelHref ? (
                <Button variant="ghost" as={Link} href={cancelHref}>
                    <ArrowLeft className="size-4" />
                    Cancel
                </Button>
            ) : null}
            <Button type="submit" disabled={processing}>
                <Save className="size-4" />
                {processing ? processingLabel : submitLabel}
            </Button>
        </div>
    );
}

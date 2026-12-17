'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { EntityDrawer } from '@/components/ui/entity-drawer';
import { JournalForm } from '@/components/journal/journal-form';

export function JournalDrawer({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    return (
        <EntityDrawer
            open={open}
            onClose={onClose}
            title="New Journal Entry"
            description="Write an entry without leaving this page."
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <JournalForm
                    mode="create"
                    redirectMode="back"
                    stickyActions
                    onCancel={requestClose}
                    onSuccess={onSuccess}
                    onDirtyChange={onDirtyChange}
                />
            )}
        </EntityDrawer>
    );
}

export function NewJournalEntryButton({
    label = 'New Entry',
    variant = 'filled',
    size = 'default',
    className,
}: {
    label?: string;
    variant?: ButtonProps['variant'];
    size?: ButtonProps['size'];
    className?: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                variant={variant}
                size={size}
                className={className}
                onClick={() => setOpen(true)}
            >
                <Plus />
                {label}
            </Button>
            <JournalDrawer open={open} onClose={() => setOpen(false)} />
        </>
    );
}

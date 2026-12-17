'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { EntityDrawer } from '@/components/ui/entity-drawer';
import { HabitForm } from '@/components/habits/habit-form';

export function HabitDrawer({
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
            title="New Habit"
            description="Create a habit without leaving this page."
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <HabitForm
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

export function NewHabitButton({
    label = 'New Habit',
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
            <HabitDrawer open={open} onClose={() => setOpen(false)} />
        </>
    );
}

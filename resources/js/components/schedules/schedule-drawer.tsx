'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { EntityDrawer } from '@/components/ui/entity-drawer';
import { ScheduleForm } from '@/components/schedules/schedule-form';

export function ScheduleDrawer({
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
            title="New Schedule"
            description="Create a time block without leaving this page."
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <ScheduleForm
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

export function NewScheduleButton({
    label = 'New Schedule',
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
            <ScheduleDrawer open={open} onClose={() => setOpen(false)} />
        </>
    );
}

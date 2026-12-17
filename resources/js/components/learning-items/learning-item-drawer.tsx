'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { EntityDrawer } from '@/components/ui/entity-drawer';
import { LearningItemForm } from '@/components/learning-items/learning-item-form';
import type { LookupOption } from '@/hooks/use-lookup-options';

export function LearningItemDrawer({
    open,
    onClose,
    presetGoal,
}: {
    open: boolean;
    onClose: () => void;
    presetGoal?: LookupOption | null;
}) {
    return (
        <EntityDrawer
            open={open}
            onClose={onClose}
            title="New Learning Item"
            description="Start tracking something new you’re learning."
        >
            {({
                options,
                optionsLoading,
                optionsError,
                requestClose,
                onDirtyChange,
                onSuccess,
            }) => (
                <LearningItemForm
                    mode="create"
                    goals={options.goals}
                    presetGoal={presetGoal}
                    optionsLoading={optionsLoading}
                    optionsError={optionsError}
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

export function NewLearningItemButton({
    presetGoal,
    label = 'New Learning Item',
    variant = 'filled',
    size = 'default',
    className,
}: {
    presetGoal?: LookupOption | null;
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
            <LearningItemDrawer
                open={open}
                onClose={() => setOpen(false)}
                presetGoal={presetGoal}
            />
        </>
    );
}

'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { EntityDrawer } from '@/components/ui/entity-drawer';
import { OpportunityForm } from '@/components/opportunities/opportunity-form';
import type { LookupOption } from '@/hooks/use-lookup-options';

export function OpportunityDrawer({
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
            title="New Opportunity"
            description="Track a potential opportunity without leaving this page."
        >
            {({
                options,
                optionsLoading,
                optionsError,
                requestClose,
                onDirtyChange,
                onSuccess,
            }) => (
                <OpportunityForm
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

export function NewOpportunityButton({
    presetGoal,
    label = 'New Opportunity',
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
            <OpportunityDrawer
                open={open}
                onClose={() => setOpen(false)}
                presetGoal={presetGoal}
            />
        </>
    );
}

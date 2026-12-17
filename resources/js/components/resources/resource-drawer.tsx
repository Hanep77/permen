'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { EntityDrawer } from '@/components/ui/entity-drawer';
import { ResourceForm } from '@/components/resources/resource-form';
import type { LookupOption } from '@/hooks/use-lookup-options';

interface ResourcePreset {
    project?: LookupOption | null;
    goal?: LookupOption | null;
    learningItem?: LookupOption | null;
}

export function ResourceDrawer({
    open,
    onClose,
    preset,
}: {
    open: boolean;
    onClose: () => void;
    preset?: ResourcePreset;
}) {
    return (
        <EntityDrawer
            open={open}
            onClose={onClose}
            title="New Resource"
            description="Save a reference material without leaving this page."
        >
            {({
                options,
                optionsLoading,
                optionsError,
                requestClose,
                onDirtyChange,
                onSuccess,
            }) => (
                <ResourceForm
                    mode="create"
                    projects={options.projects}
                    goals={options.goals}
                    learningItems={options.learningItems}
                    preset={preset}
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

export function NewResourceButton({
    preset,
    label = 'New Resource',
    variant = 'filled',
    size = 'default',
    className,
}: {
    preset?: ResourcePreset;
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
            <ResourceDrawer
                open={open}
                onClose={() => setOpen(false)}
                preset={preset}
            />
        </>
    );
}

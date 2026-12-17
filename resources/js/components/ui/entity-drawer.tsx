"use client";

import { useEffect, useState, type ReactNode } from 'react';
import { Sheet } from '@/components/ui/sheet';
import { useLookupOptions, type LookupOptions } from '@/hooks/use-lookup-options';

export interface EntityDrawerRenderProps {
    options: LookupOptions;
    optionsLoading: boolean;
    optionsError: boolean;
    requestClose: () => void;
    onDirtyChange: (dirty: boolean) => void;
    onSuccess: () => void;
}

interface EntityDrawerProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    loadOptions?: boolean;
    children: (props: EntityDrawerRenderProps) => ReactNode;
}

export function EntityDrawer({
    open,
    onClose,
    title,
    description,
    loadOptions = true,
    children,
}: EntityDrawerProps) {
    const { options, loading, error } = useLookupOptions(open && loadOptions);
    const [dirty, setDirty] = useState(false);

    useEffect(() => {
        if (!open) {
            setDirty(false);
        }
    }, [open]);

    const requestClose = () => {
        if (dirty && !window.confirm('Discard unsaved changes?')) {
            return;
        }

        setDirty(false);
        onClose();
    };

    const handleSuccess = () => {
        setDirty(false);
        onClose();
    };

    return (
        <Sheet
            open={open}
            onClose={requestClose}
            title={title}
            description={description}
        >
            {children({
                options,
                optionsLoading: loading,
                optionsError: error,
                requestClose,
                onDirtyChange: setDirty,
                onSuccess: handleSuccess,
            })}
        </Sheet>
    );
}

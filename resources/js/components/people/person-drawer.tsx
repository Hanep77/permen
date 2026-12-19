'use client';

import { EntityDrawer } from '@/components/ui/entity-drawer';
import { PersonForm } from '@/components/people/person-form';

export function PersonDrawer({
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
            title="New Person"
            description="Add someone to your directory without leaving this page."
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <PersonForm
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

'use client';

import { EntityDrawer } from '@/components/ui/entity-drawer';
import { InboxItemForm } from '@/components/inbox/inbox-item-form';

export function InboxItemDrawer({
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
            title="Quick Capture"
            description="Capture a thought or task for later triage."
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <InboxItemForm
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

'use client';

import { EntityDrawer } from '@/components/ui/entity-drawer';
import { TransactionForm } from '@/components/transactions/transaction-form';

export function TransactionDrawer({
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
            title="New Transaction"
            description="Record a transaction without leaving this page."
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <TransactionForm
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

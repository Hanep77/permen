'use client';

import { Head } from '@inertiajs/react';
import transactions from '@/routes/transactions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    TransactionForm,
    type TransactionRecord,
} from '@/components/transactions/transaction-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function TransactionsEdit({
    transaction,
}: {
    transaction: TransactionRecord;
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Finance', href: transactions.index().url },
        {
            title: transaction.title,
            href: transactions.show(transaction.id).url,
        },
        { title: 'Edit', href: transactions.edit(transaction.id).url },
    ];

    (
        TransactionsEdit as typeof TransactionsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${transaction.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Transaction
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your transaction details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Transaction Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <TransactionForm
                            mode="edit"
                            transaction={transaction}
                            cancelHref={transactions.show(transaction.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

'use client';

import { Head } from '@inertiajs/react';
import transactions from '@/routes/transactions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TransactionForm } from '@/components/transactions/transaction-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function TransactionsCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Finance', href: transactions.index().url },
        { title: 'Create', href: transactions.create().url },
    ];

    (
        TransactionsCreate as typeof TransactionsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Transaction" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Transaction
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Record a new income or expense
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Transaction Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <TransactionForm
                            mode="create"
                            cancelHref={transactions.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

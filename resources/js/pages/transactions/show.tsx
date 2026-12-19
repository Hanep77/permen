'use client';

import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Calendar, Edit, Tag, Trash2 } from 'lucide-react';
import transactions from '@/routes/transactions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusBadge, statusVariants } from '@/components/crud';
import { formatCurrencyValue, formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    transaction: {
        id: number;
        title: string;
        type: string;
        amount: string;
        category: string | null;
        transaction_date: string;
        notes: string | null;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function TransactionsShow({ transaction }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Finance', href: transactions.index().url },
        {
            title: transaction.title,
            href: transactions.show(transaction.id).url,
        },
    ];

    (
        TransactionsShow as typeof TransactionsShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const isIncome = transaction.type === 'income';

    return (
        <>
            <Head title={transaction.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-headline-small text-on-surface">
                                {transaction.title}
                            </h1>
                            <StatusBadge
                                value={transaction.type}
                                variants={statusVariants.transaction}
                            />
                        </div>
                        <p
                            className={`text-title-large mt-1 font-medium ${
                                isIncome ? 'text-primary' : 'text-error'
                            }`}
                        >
                            {isIncome ? '+' : '-'}
                            {formatCurrencyValue(transaction.amount)}
                        </p>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Created by {transaction.user.name} ·{' '}
                            {new Date(
                                transaction.created_at,
                            ).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={transactions.edit(transaction.id).url}
                        >
                            <Edit className="size-4" />
                            Edit
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setShowDeleteDialog(true)}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {transaction.notes ? (
                                    <p className="text-body-medium text-on-surface whitespace-pre-wrap">
                                        {transaction.notes}
                                    </p>
                                ) : (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No notes provided.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Date
                                    </span>
                                    <span className="text-right text-sm font-medium">
                                        <Calendar className="mr-1 inline size-4" />
                                        {formatDateOnlyValue(
                                            transaction.transaction_date,
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Category
                                    </span>
                                    <span className="text-right text-sm font-medium">
                                        <Tag className="mr-1 inline size-4" />
                                        {transaction.category ??
                                            'Uncategorized'}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() =>
                        destroy(transactions.destroy(transaction.id).url)
                    }
                    title="Delete Transaction"
                    description="Are you sure you want to delete this transaction? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

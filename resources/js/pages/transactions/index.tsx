'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import transactions from '@/routes/transactions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    CrudFilterBar,
    CrudIndexLayout,
    CrudList,
    CrudListItem,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    StatusBadge,
    statusVariants,
    transactionTypeOptions,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { TransactionDrawer } from '@/components/transactions/transaction-drawer';
import { formatCurrencyValue, formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Transaction {
    id: number;
    title: string;
    type: string;
    amount: string;
    category: string | null;
    transaction_date: string;
    notes: string | null;
}

interface Filters {
    search?: string;
    type?: string;
    category?: string;
}

interface Summary {
    income: number;
    expenses: number;
    balance: number;
}

export default function TransactionsIndex({
    transactions: transactionsData,
    filters,
    categories,
    summary,
}: {
    transactions: Paginated<Transaction>;
    filters: Filters;
    categories: string[];
    summary: Summary;
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, update, submit } = useCrudFilters(
        transactions.index().url,
        {
            search: filters.search || '',
            type: filters.type || '',
            category: filters.category || '',
        },
        'permen:transactions:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Finance', href: transactions.index().url },
    ];

    (
        TransactionsIndex as typeof TransactionsIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const categoryOptions = [
        { value: '', label: 'All Categories' },
        ...categories.map((category) => ({
            value: category,
            label: category,
        })),
    ];

    const summaryCards = [
        {
            label: 'Income',
            value: summary.income,
            icon: TrendingUp,
            tone: 'text-primary',
        },
        {
            label: 'Expenses',
            value: summary.expenses,
            icon: TrendingDown,
            tone: 'text-error',
        },
        {
            label: 'Balance',
            value: summary.balance,
            icon: Wallet,
            tone: summary.balance >= 0 ? 'text-on-surface' : 'text-error',
        },
    ];

    return (
        <CrudIndexLayout
            title="Finance"
            description="Track your income, spending, and overall balance"
            createHref={transactions.create().url}
            createLabel="New Transaction"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Transaction
                </Button>
            }
            emptyTitle="No transactions yet"
            emptyDescription="Record your first transaction to start tracking your finances."
            emptyActionLabel="Add Transaction"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <TransactionDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={transactionsData.data.length === 0}
            paginationLinks={transactionsData.links}
            beforeCard={
                <div className="grid gap-4 sm:grid-cols-3">
                    {summaryCards.map((card) => (
                        <Card key={card.label}>
                            <CardContent className="p-4 pt-4">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-body-small text-on-surface-variant">
                                        {card.label}
                                    </span>
                                    <card.icon
                                        className={`size-4 ${card.tone}`}
                                    />
                                </div>
                                <p
                                    className={`text-headline-small mt-2 ${card.tone}`}
                                >
                                    {formatCurrencyValue(card.value)}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            }
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search transactions..."
                    onSubmit={submit}
                    fields={[
                        {
                            value: values.type,
                            onChange: (value) => update('type', value),
                            options: transactionTypeOptions,
                            placeholder: 'Type',
                            widthClassName: 'w-[160px]',
                        },
                        {
                            value: values.category,
                            onChange: (value) => update('category', value),
                            options: categoryOptions,
                            placeholder: 'Category',
                            widthClassName: 'w-[180px]',
                        },
                    ]}
                />
            }
        >
            <CrudList>
                {transactionsData.data.map((transaction) => (
                    <CrudListItem
                        key={transaction.id}
                        rowHref={transactions.show(transaction.id).url}
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={
                                            transactions.show(transaction.id)
                                                .url
                                        }
                                        className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        <ItemTitle>
                                            {transaction.title}
                                        </ItemTitle>
                                    </Link>
                                    <StatusBadge
                                        value={transaction.type}
                                        variants={statusVariants.transaction}
                                    />
                                    {transaction.category ? (
                                        <Badge variant="outline">
                                            {transaction.category}
                                        </Badge>
                                    ) : null}
                                </div>
                                {transaction.notes ? (
                                    <ItemDescription>
                                        {transaction.notes}
                                    </ItemDescription>
                                ) : null}
                                <ItemMeta>
                                    <span>
                                        {formatDateOnlyValue(
                                            transaction.transaction_date,
                                        )}
                                    </span>
                                </ItemMeta>
                            </div>
                            <p
                                className={`text-body-large shrink-0 font-medium ${
                                    transaction.type === 'income'
                                        ? 'text-primary'
                                        : 'text-error'
                                }`}
                            >
                                {transaction.type === 'income' ? '+' : '-'}
                                {formatCurrencyValue(transaction.amount)}
                            </p>
                        </div>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

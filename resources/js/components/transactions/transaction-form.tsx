'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import transactions from '@/routes/transactions';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FormActions } from '@/components/ui/form-actions';
import { dateInputValueFromNow, toDateInputValue } from '@/lib/utils';

export interface TransactionRecord {
    id: number;
    title: string;
    type: string;
    amount: string;
    category: string | null;
    transaction_date: string;
    notes: string | null;
}

interface TransactionFormProps {
    mode: 'create' | 'edit';
    transaction?: TransactionRecord;
    redirectMode?: 'back' | 'show';
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
}

interface FormValues {
    title: string;
    type: string;
    amount: string;
    category: string;
    transaction_date: string;
    notes: string;
}

const typeOptions = [
    { value: 'expense', label: 'Expense' },
    { value: 'income', label: 'Income' },
];

function formatAmountInput(value: string): string {
    const digits = value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');

    if (digits === '') {
        return '';
    }

    return new Intl.NumberFormat('id-ID').format(Number(digits));
}

function buildInitial(
    mode: 'create' | 'edit',
    transaction?: TransactionRecord,
): FormValues {
    if (mode === 'edit' && transaction) {
        return {
            title: transaction.title,
            type: transaction.type,
            amount: String(Math.trunc(Number(transaction.amount))),
            category: transaction.category ?? '',
            transaction_date: toDateInputValue(transaction.transaction_date),
            notes: transaction.notes ?? '',
        };
    }

    return {
        title: '',
        type: 'expense',
        amount: '',
        category: '',
        transaction_date: dateInputValueFromNow(0),
        notes: '',
    };
}

export function TransactionForm({
    mode,
    transaction,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
}: TransactionFormProps) {
    const [initial] = useState<FormValues>(() =>
        buildInitial(mode, transaction),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && transaction) {
            put(transactions.update(transaction.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        transform((values) => ({
            ...values,
            category:
                values.category.trim() === '' ? null : values.category.trim(),
            notes: values.notes === '' ? null : values.notes,
            redirect: redirectMode,
        }));
        post(transactions.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="e.g. Grocery shopping"
                maxLength={100}
                required
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <Select
                    label="Type"
                    value={data.type}
                    onChange={(event) => setData('type', event.target.value)}
                    options={typeOptions}
                    error={errors.type}
                    required
                />
                <Input
                    label="Amount"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={formatAmountInput(data.amount)}
                    onChange={(event) =>
                        setData('amount', event.target.value.replace(/\D/g, ''))
                    }
                    error={errors.amount}
                    placeholder="0"
                    required
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Category"
                    value={data.category}
                    onChange={(event) =>
                        setData('category', event.target.value)
                    }
                    error={errors.category}
                    placeholder="e.g. Food"
                    maxLength={50}
                />
                <Input
                    label="Date"
                    type="date"
                    value={data.transaction_date}
                    onChange={(event) =>
                        setData('transaction_date', event.target.value)
                    }
                    error={errors.transaction_date}
                    required
                />
            </div>

            <Textarea
                label="Notes"
                value={data.notes}
                onChange={(event) => setData('notes', event.target.value)}
                error={errors.notes}
                placeholder="Add optional notes..."
                rows={4}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Transaction')
                }
                processingLabel={
                    processingLabel ??
                    (mode === 'edit' ? 'Saving...' : 'Creating...')
                }
                cancelHref={cancelHref}
                onCancel={onCancel}
                sticky={stickyActions}
            />
        </form>
    );
}

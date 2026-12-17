'use client';

import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Calendar, Edit, Trash2 } from 'lucide-react';
import journal from '@/routes/journal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { StatusBadge, statusVariants } from '@/components/crud';
import { formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    entry: {
        id: number;
        entry_date: string;
        title: string;
        content: string;
        mood: string | null;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function JournalShow({ entry }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Journal', href: journal.index().url },
        { title: entry.title, href: journal.show(entry.id).url },
    ];

    (
        JournalShow as typeof JournalShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={entry.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-headline-small text-on-surface">
                            {entry.title}
                        </h1>
                        <p className="text-on-surface-variant mt-1 flex flex-wrap items-center gap-2 text-sm">
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="size-4" />
                                {formatDateOnlyValue(entry.entry_date, {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </span>
                            {entry.mood ? (
                                <StatusBadge
                                    value={entry.mood}
                                    variants={statusVariants.mood}
                                />
                            ) : null}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={journal.edit(entry.id).url}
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

                <Card>
                    <CardHeader>
                        <CardTitle>Entry</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <MarkdownContent content={entry.content} />
                    </CardContent>
                </Card>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() => destroy(journal.destroy(entry.id).url)}
                    title="Delete Journal Entry"
                    description="Are you sure you want to delete this entry? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

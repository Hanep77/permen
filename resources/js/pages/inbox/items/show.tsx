'use client';

import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Check,
    CircleCheck,
    ClipboardList,
    Edit,
    ExternalLink,
    RotateCcw,
    Trash2,
} from 'lucide-react';
import inbox from '@/routes/inbox';
import notes from '@/routes/notes';
import todos from '@/routes/todos';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { StatusBadge, formatLabel, statusVariants } from '@/components/crud';
import { formatDateTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    item: {
        id: number;
        title: string;
        content: string | null;
        status: string;
        processed_at: string | null;
        converted_to: string | null;
        converted_id: number | null;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function InboxItemsShow({ item }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Inbox', href: inbox.index().url },
        { title: item.title, href: inbox.items.show(item.id).url },
    ];

    (
        InboxItemsShow as typeof InboxItemsShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const processItem = () => {
        router.post(
            inbox.items.process(item.id).url,
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const reopenItem = () => {
        router.post(
            inbox.items.reopen(item.id).url,
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const convertItem = (target: 'todo' | 'note') => {
        router.post(inbox.items.convert(item.id).url, { target });
    };

    const convertedUrl =
        item.converted_to === 'todo' && item.converted_id !== null
            ? todos.show(item.converted_id).url
            : item.converted_to === 'note' && item.converted_id !== null
              ? notes.show(item.converted_id).url
              : null;

    return (
        <>
            <Head title={item.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-headline-small text-on-surface">
                                {item.title}
                            </h1>
                            <StatusBadge
                                value={item.status}
                                variants={statusVariants.inbox}
                            />
                            {item.converted_to ? (
                                <Badge variant="outline">
                                    Converted to{' '}
                                    {formatLabel(item.converted_to)}
                                </Badge>
                            ) : null}
                        </div>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Captured by {item.user.name} ·{' '}
                            {formatDateTimeValue(item.created_at)}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={inbox.items.edit(item.id).url}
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
                                <CardTitle>Details</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {item.content ? (
                                    <MarkdownContent content={item.content} />
                                ) : (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No details provided.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {item.status === 'unread' ? (
                                    <Button
                                        type="button"
                                        variant="tonal"
                                        className="w-full"
                                        onClick={processItem}
                                    >
                                        <Check className="size-4" />
                                        Mark as Processed
                                    </Button>
                                ) : item.converted_to === null ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full"
                                        onClick={reopenItem}
                                    >
                                        <RotateCcw className="size-4" />
                                        Reopen
                                    </Button>
                                ) : null}

                                {item.converted_to === null ? (
                                    <div className="grid gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="w-full"
                                            onClick={() => convertItem('todo')}
                                        >
                                            <CircleCheck className="size-4" />
                                            Convert to Todo
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="w-full"
                                            onClick={() => convertItem('note')}
                                        >
                                            <ClipboardList className="size-4" />
                                            Convert to Note
                                        </Button>
                                    </div>
                                ) : null}

                                {convertedUrl && item.converted_to ? (
                                    <Button
                                        variant="outline"
                                        className="w-full"
                                        as={Link}
                                        href={convertedUrl}
                                    >
                                        Open {formatLabel(item.converted_to)}
                                        <ExternalLink className="size-4" />
                                    </Button>
                                ) : null}

                                {item.processed_at ? (
                                    <p className="text-body-small text-on-surface-variant">
                                        Processed{' '}
                                        {new Date(
                                            item.processed_at,
                                        ).toLocaleString()}
                                    </p>
                                ) : null}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() => destroy(inbox.items.destroy(item.id).url)}
                    title="Delete Inbox Item"
                    description="Are you sure you want to delete this inbox item? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

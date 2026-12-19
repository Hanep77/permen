'use client';

import { Head } from '@inertiajs/react';
import inbox from '@/routes/inbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    InboxItemForm,
    type InboxItemRecord,
} from '@/components/inbox/inbox-item-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function InboxItemsEdit({ item }: { item: InboxItemRecord }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Inbox', href: inbox.index().url },
        { title: item.title, href: inbox.items.show(item.id).url },
        { title: 'Edit', href: inbox.items.edit(item.id).url },
    ];

    (
        InboxItemsEdit as typeof InboxItemsEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${item.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Capture
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update this inbox item
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Capture Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <InboxItemForm
                            mode="edit"
                            item={item}
                            cancelHref={inbox.items.show(item.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

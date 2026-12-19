'use client';

import { Head } from '@inertiajs/react';
import inbox from '@/routes/inbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InboxItemForm } from '@/components/inbox/inbox-item-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function InboxItemsCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Inbox', href: inbox.index().url },
        { title: 'New Capture', href: inbox.items.create().url },
    ];

    (
        InboxItemsCreate as typeof InboxItemsCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="New Capture" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        New Capture
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Capture a thought, task, or note for later triage
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Capture Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <InboxItemForm
                            mode="create"
                            cancelHref={inbox.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

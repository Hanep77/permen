'use client';

import { Head } from '@inertiajs/react';
import journal from '@/routes/journal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { JournalForm } from '@/components/journal/journal-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function JournalCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Journal', href: journal.index().url },
        { title: 'Create', href: journal.create().url },
    ];

    (
        JournalCreate as typeof JournalCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="New Journal Entry" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        New Journal Entry
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Capture your thoughts and reflections
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Entry Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <JournalForm
                            mode="create"
                            cancelHref={journal.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

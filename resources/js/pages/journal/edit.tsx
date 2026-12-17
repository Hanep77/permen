'use client';

import { Head } from '@inertiajs/react';
import journal from '@/routes/journal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    JournalForm,
    type JournalEntryRecord,
} from '@/components/journal/journal-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function JournalEdit({ entry }: { entry: JournalEntryRecord }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Journal', href: journal.index().url },
        { title: entry.title, href: journal.show(entry.id).url },
        { title: 'Edit', href: journal.edit(entry.id).url },
    ];

    (
        JournalEdit as typeof JournalEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${entry.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Journal Entry
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your journal entry
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Entry Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <JournalForm
                            mode="edit"
                            entry={entry}
                            cancelHref={journal.show(entry.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

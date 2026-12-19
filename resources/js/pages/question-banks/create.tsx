'use client';

import { Head } from '@inertiajs/react';
import questionBanks from '@/routes/question-banks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QuestionBankForm } from '@/components/question-banks/question-bank-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function QuestionBanksCreate() {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Question Banks', href: questionBanks.index().url },
        { title: 'Create', href: questionBanks.create().url },
    ];

    (
        QuestionBanksCreate as typeof QuestionBanksCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Question Bank" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Question Bank
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Start a new collection of questions
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Question Bank Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <QuestionBankForm
                            mode="create"
                            cancelHref={questionBanks.index().url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

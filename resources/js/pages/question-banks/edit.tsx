'use client';

import { Head } from '@inertiajs/react';
import questionBanks from '@/routes/question-banks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    QuestionBankForm,
    type QuestionBankRecord,
} from '@/components/question-banks/question-bank-form';
import type { BreadcrumbItem } from '@/types/navigation';

export default function QuestionBanksEdit({
    questionBank,
}: {
    questionBank: QuestionBankRecord;
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Question Banks', href: questionBanks.index().url },
        {
            title: questionBank.title,
            href: questionBanks.show(questionBank.id).url,
        },
        { title: 'Edit', href: questionBanks.edit(questionBank.id).url },
    ];

    (
        QuestionBanksEdit as typeof QuestionBanksEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${questionBank.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Question Bank
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your question bank details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Question Bank Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <QuestionBankForm
                            mode="edit"
                            questionBank={questionBank}
                            cancelHref={questionBanks.show(questionBank.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

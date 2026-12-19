'use client';

import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import questionBanks from '@/routes/question-banks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    CrudFilterBar,
    CrudIndexLayout,
    CrudList,
    CrudListItem,
    ItemDescription,
    ItemMeta,
    ItemTitle,
    useCrudFilters,
    type Paginated,
} from '@/components/crud';
import { stripMarkdown } from '@/components/ui/markdown-content';
import { QuestionBankDrawer } from '@/components/question-banks/question-bank-drawer';
import type { BreadcrumbItem } from '@/types/navigation';

interface QuestionBank {
    id: number;
    title: string;
    description: string | null;
    questions_count: number;
    created_at: string;
}

interface Filters {
    search?: string;
}

export default function QuestionBanksIndex({
    questionBanks: questionBanksData,
    filters,
}: {
    questionBanks: Paginated<QuestionBank>;
    filters: Filters;
}) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { values, set, submit } = useCrudFilters(
        questionBanks.index().url,
        {
            search: filters.search || '',
        },
        'permen:question-banks:filters',
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Question Banks', href: questionBanks.index().url },
    ];

    (
        QuestionBanksIndex as typeof QuestionBanksIndex & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <CrudIndexLayout
            title="Question Banks"
            description="Organize practice questions and answers into focused banks"
            createHref={questionBanks.create().url}
            createLabel="New Question Bank"
            createAction={
                <Button onClick={() => setIsDrawerOpen(true)}>
                    <Plus className="size-5" />
                    New Question Bank
                </Button>
            }
            emptyTitle="No question banks yet"
            emptyDescription="Create your first question bank to start collecting questions."
            emptyActionLabel="Create Question Bank"
            emptyActionOnClick={() => setIsDrawerOpen(true)}
            drawers={
                <QuestionBankDrawer
                    open={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                />
            }
            isEmpty={questionBanksData.data.length === 0}
            paginationLinks={questionBanksData.links}
            filterBar={
                <CrudFilterBar
                    searchValue={values.search}
                    onSearchChange={(value) => set('search', value)}
                    searchPlaceholder="Search question banks..."
                    onSubmit={submit}
                />
            }
        >
            <CrudList>
                {questionBanksData.data.map((questionBank) => (
                    <CrudListItem
                        key={questionBank.id}
                        rowHref={questionBanks.show(questionBank.id).url}
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={questionBanks.show(questionBank.id).url}
                                className="focus-visible:ring-primary min-w-0 rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <ItemTitle>{questionBank.title}</ItemTitle>
                            </Link>
                            <Badge variant="outline">
                                {questionBank.questions_count}{' '}
                                {questionBank.questions_count === 1
                                    ? 'question'
                                    : 'questions'}
                            </Badge>
                        </div>
                        {questionBank.description ? (
                            <ItemDescription>
                                {stripMarkdown(questionBank.description)}
                            </ItemDescription>
                        ) : null}
                        <ItemMeta>
                            <span>
                                Created{' '}
                                {new Date(
                                    questionBank.created_at,
                                ).toLocaleDateString()}
                            </span>
                        </ItemMeta>
                    </CrudListItem>
                ))}
            </CrudList>
        </CrudIndexLayout>
    );
}

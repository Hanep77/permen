'use client';

import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import questionBanks from '@/routes/question-banks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { StatusBadge, statusVariants } from '@/components/crud';
import { QuestionDrawer } from '@/components/question-banks/question-drawer';
import type { QuestionRecord } from '@/components/question-banks/question-form';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    questionBank: {
        id: number;
        title: string;
        description: string | null;
        questions_count: number;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
    questions: QuestionRecord[];
}

export default function QuestionBanksShow({ questionBank, questions }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [questionDrawerOpen, setQuestionDrawerOpen] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState<
        QuestionRecord | undefined
    >(undefined);
    const [deletingQuestion, setDeletingQuestion] =
        useState<QuestionRecord | null>(null);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const openCreateQuestion = () => {
        setEditingQuestion(undefined);
        setQuestionDrawerOpen(true);
    };

    const openEditQuestion = (question: QuestionRecord) => {
        setEditingQuestion(question);
        setQuestionDrawerOpen(true);
    };

    const deleteQuestion = () => {
        if (deletingQuestion === null) {
            return;
        }

        router.delete(
            questionBanks.questions.destroy([
                questionBank.id,
                deletingQuestion.id,
            ]).url,
            {
                preserveScroll: true,
                onSuccess: () => setDeletingQuestion(null),
            },
        );
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Question Banks', href: questionBanks.index().url },
        {
            title: questionBank.title,
            href: questionBanks.show(questionBank.id).url,
        },
    ];

    (
        QuestionBanksShow as typeof QuestionBanksShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={questionBank.title} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-headline-small text-on-surface">
                                {questionBank.title}
                            </h1>
                            <Badge variant="outline">
                                {questionBank.questions_count}{' '}
                                {questionBank.questions_count === 1
                                    ? 'question'
                                    : 'questions'}
                            </Badge>
                        </div>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Created by {questionBank.user.name} ·{' '}
                            {new Date(
                                questionBank.created_at,
                            ).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={questionBanks.edit(questionBank.id).url}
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
                        <CardTitle>Description</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {questionBank.description ? (
                            <MarkdownContent
                                content={questionBank.description}
                            />
                        ) : (
                            <p className="text-body-medium text-on-surface-variant">
                                No description provided.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h2 className="text-title-large text-on-surface">
                            Questions
                        </h2>
                        <p className="text-body-medium text-on-surface-variant">
                            Review and manage questions in this bank.
                        </p>
                    </div>
                    <Button onClick={openCreateQuestion}>
                        <Plus className="size-4" />
                        Add Question
                    </Button>
                </div>

                {questions.length === 0 ? (
                    <Card variant="filled">
                        <CardContent className="p-6">
                            <p className="text-body-medium text-on-surface-variant">
                                No questions yet. Add your first question to get
                                started.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {questions.map((question, index) => (
                            <Card key={question.id}>
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant="secondary">
                                                Q{index + 1}
                                            </Badge>
                                            <StatusBadge
                                                value={question.difficulty}
                                                variants={
                                                    statusVariants.difficulty
                                                }
                                            />
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() =>
                                                    openEditQuestion(question)
                                                }
                                                aria-label="Edit question"
                                            >
                                                <Edit className="size-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() =>
                                                    setDeletingQuestion(
                                                        question,
                                                    )
                                                }
                                                aria-label="Delete question"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4 pt-0">
                                    <div>
                                        <p className="text-label-medium text-on-surface-variant">
                                            Question
                                        </p>
                                        <p className="text-body-large text-on-surface mt-1 whitespace-pre-wrap">
                                            {question.question}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-label-medium text-on-surface-variant">
                                            Answer
                                        </p>
                                        <p className="text-body-medium text-on-surface mt-1 whitespace-pre-wrap">
                                            {question.answer}
                                        </p>
                                    </div>
                                    {question.explanation ? (
                                        <div>
                                            <p className="text-label-medium text-on-surface-variant">
                                                Explanation
                                            </p>
                                            <p className="text-body-medium text-on-surface-variant mt-1 whitespace-pre-wrap">
                                                {question.explanation}
                                            </p>
                                        </div>
                                    ) : null}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                <QuestionDrawer
                    key={editingQuestion?.id ?? 'new'}
                    open={questionDrawerOpen}
                    onClose={() => setQuestionDrawerOpen(false)}
                    questionBankId={questionBank.id}
                    question={editingQuestion}
                />

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() =>
                        destroy(questionBanks.destroy(questionBank.id).url)
                    }
                    title="Delete Question Bank"
                    description="Are you sure you want to delete this question bank and its questions? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />

                <ConfirmDialog
                    isOpen={deletingQuestion !== null}
                    onClose={() => setDeletingQuestion(null)}
                    onConfirm={deleteQuestion}
                    title="Delete Question"
                    description="Are you sure you want to delete this question? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                />
            </div>
        </>
    );
}

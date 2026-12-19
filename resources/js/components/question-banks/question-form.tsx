'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import questionBanks from '@/routes/question-banks';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FormActions } from '@/components/ui/form-actions';

export interface QuestionRecord {
    id: number;
    question: string;
    answer: string;
    explanation: string | null;
    difficulty: string;
}

interface QuestionFormProps {
    mode: 'create' | 'edit';
    questionBankId: number;
    question?: QuestionRecord;
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
}

interface FormValues {
    question: string;
    answer: string;
    explanation: string;
    difficulty: string;
}

const difficultyOptions = [
    { value: 'easy', label: 'Easy' },
    { value: 'medium', label: 'Medium' },
    { value: 'hard', label: 'Hard' },
];

function buildInitial(
    mode: 'create' | 'edit',
    question?: QuestionRecord,
): FormValues {
    if (mode === 'edit' && question) {
        return {
            question: question.question,
            answer: question.answer,
            explanation: question.explanation ?? '',
            difficulty: question.difficulty,
        };
    }

    return {
        question: '',
        answer: '',
        explanation: '',
        difficulty: 'medium',
    };
}

export function QuestionForm({
    mode,
    questionBankId,
    question,
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
}: QuestionFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, question));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && question) {
            put(
                questionBanks.questions.update([questionBankId, question.id])
                    .url,
                {
                    preserveScroll: true,
                    onSuccess: () => onSuccess?.(),
                },
            );

            return;
        }

        transform((values) => ({
            ...values,
            explanation: values.explanation === '' ? null : values.explanation,
        }));
        post(questionBanks.questions.store(questionBankId).url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Textarea
                label="Question"
                value={data.question}
                onChange={(event) => setData('question', event.target.value)}
                error={errors.question}
                placeholder="Type the question..."
                rows={4}
                required
            />

            <Textarea
                label="Answer"
                value={data.answer}
                onChange={(event) => setData('answer', event.target.value)}
                error={errors.answer}
                placeholder="Type the answer..."
                rows={3}
                required
            />

            <Select
                label="Difficulty"
                value={data.difficulty}
                onChange={(event) => setData('difficulty', event.target.value)}
                options={difficultyOptions}
                error={errors.difficulty}
                required
            />

            <Textarea
                label="Explanation"
                value={data.explanation}
                onChange={(event) => setData('explanation', event.target.value)}
                error={errors.explanation}
                placeholder="Add an optional explanation..."
                rows={4}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Add Question')
                }
                processingLabel={
                    processingLabel ??
                    (mode === 'edit' ? 'Saving...' : 'Adding...')
                }
                cancelHref={cancelHref}
                onCancel={onCancel}
                sticky={stickyActions}
            />
        </form>
    );
}

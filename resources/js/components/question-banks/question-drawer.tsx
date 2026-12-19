'use client';

import { EntityDrawer } from '@/components/ui/entity-drawer';
import {
    QuestionForm,
    type QuestionRecord,
} from '@/components/question-banks/question-form';

export function QuestionDrawer({
    open,
    onClose,
    questionBankId,
    question,
}: {
    open: boolean;
    onClose: () => void;
    questionBankId: number;
    question?: QuestionRecord;
}) {
    const isEditing = question !== undefined;

    return (
        <EntityDrawer
            open={open}
            onClose={onClose}
            title={isEditing ? 'Edit Question' : 'Add Question'}
            description={
                isEditing
                    ? 'Update the question details.'
                    : 'Add a question to this bank.'
            }
            loadOptions={false}
        >
            {({ requestClose, onDirtyChange, onSuccess }) => (
                <QuestionForm
                    mode={isEditing ? 'edit' : 'create'}
                    questionBankId={questionBankId}
                    question={question}
                    stickyActions
                    onCancel={requestClose}
                    onSuccess={onSuccess}
                    onDirtyChange={onDirtyChange}
                />
            )}
        </EntityDrawer>
    );
}

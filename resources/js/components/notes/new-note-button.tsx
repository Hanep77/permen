'use client';

import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import notes from '@/routes/notes';
import { Button, type ButtonProps } from '@/components/ui/button';

export function NewNoteButton({
    projectId,
    goalId,
    learningItemId,
    label = 'New Note',
    variant = 'filled',
    size = 'default',
    className,
    onBeforeCreate,
}: {
    projectId?: number;
    goalId?: number;
    learningItemId?: number;
    label?: string;
    variant?: ButtonProps['variant'];
    size?: ButtonProps['size'];
    className?: string;
    onBeforeCreate?: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const createNote = () => {
        if (processing) {
            return;
        }

        onBeforeCreate?.();
        setProcessing(true);

        const query: Record<string, number> = {};

        if (projectId) {
            query.project_id = projectId;
        }

        if (goalId) {
            query.goal_id = goalId;
        }

        if (learningItemId) {
            query.learning_item_id = learningItemId;
        }

        router.post(
            notes.quick({ query }).url,
            {},
            {
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <Button
            type="button"
            variant={variant}
            size={size}
            className={className}
            onClick={createNote}
            disabled={processing}
        >
            <Plus />
            {processing ? 'Creating...' : label}
        </Button>
    );
}

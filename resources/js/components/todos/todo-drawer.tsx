'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import todos from '@/routes/todos';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import {
    TodoForm,
    type TodoOption,
    type TodoParentPreset,
} from '@/components/todos/todo-form';

interface TodoOptionsResponse {
    projects: TodoOption[];
    goals: TodoOption[];
    learningItems: TodoOption[];
}

export function TodoDrawer({
    open,
    onClose,
    preset,
}: {
    open: boolean;
    onClose: () => void;
    preset?: TodoParentPreset;
}) {
    const [options, setOptions] = useState<TodoOptionsResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [dirty, setDirty] = useState(false);

    useEffect(() => {
        if (!open) {
            setDirty(false);

            return;
        }

        let cancelled = false;
        setLoading(true);
        setLoadError(false);

        fetch(todos.options().url, { headers: { Accept: 'application/json' } })
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load todo options');
                }

                return response.json() as Promise<TodoOptionsResponse>;
            })
            .then((data) => {
                if (!cancelled) {
                    setOptions(data);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setLoadError(true);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [open]);

    const requestClose = () => {
        if (dirty && !window.confirm('Discard unsaved changes?')) {
            return;
        }

        setDirty(false);
        onClose();
    };

    const handleSuccess = () => {
        setDirty(false);
        onClose();
    };

    return (
        <Sheet
            open={open}
            onClose={requestClose}
            title="New Todo"
            description="Add a task without leaving this page."
        >
            <TodoForm
                mode="create"
                preset={preset}
                projects={options?.projects ?? []}
                goals={options?.goals ?? []}
                learningItems={options?.learningItems ?? []}
                optionsLoading={loading}
                optionsError={loadError}
                redirectMode="back"
                stickyActions
                onCancel={requestClose}
                onSuccess={handleSuccess}
                onDirtyChange={setDirty}
                submitLabel="Create Todo"
                processingLabel="Creating..."
                editorHeight={180}
            />
        </Sheet>
    );
}

export function NewTodoButton({
    preset,
    label = 'New Todo',
    variant = 'filled',
    size = 'default',
    className,
}: {
    preset?: TodoParentPreset;
    label?: string;
    variant?: ButtonProps['variant'];
    size?: ButtonProps['size'];
    className?: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                variant={variant}
                size={size}
                className={className}
                onClick={() => setOpen(true)}
            >
                <Plus />
                {label}
            </Button>
            <TodoDrawer
                open={open}
                onClose={() => setOpen(false)}
                preset={preset}
            />
        </>
    );
}

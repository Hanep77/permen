'use client';

import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Loader2, Plus } from 'lucide-react';
import todos from '@/routes/todos';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function QuickAddTodo({
    placeholder = 'Add a todo for today...',
}: {
    placeholder?: string;
}) {
    const [title, setTitle] = useState('');
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = title.trim();

        if (trimmed === '' || processing) {
            return;
        }

        setProcessing(true);
        router.post(
            todos.quick().url,
            { title: trimmed },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => setTitle(''),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <form onSubmit={handleSubmit} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
                <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={placeholder}
                    maxLength={100}
                    className="border-outline-variant bg-surface-container-lowest h-12 rounded-full pr-4 pl-5"
                    aria-label="Quick add todo title"
                />
            </div>
            <Button
                type="submit"
                size="icon"
                disabled={processing || title.trim() === ''}
                aria-label="Add todo"
                className="shrink-0"
            >
                {processing ? <Loader2 className="animate-spin" /> : <Plus />}
            </Button>
        </form>
    );
}

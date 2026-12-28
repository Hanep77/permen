'use client';

import { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Calendar, Check, ChevronRight, Flag, Loader2 } from 'lucide-react';
import todos from '@/routes/todos';
import projects from '@/routes/projects';
import goals from '@/routes/goals';
import learningItems from '@/routes/learning-items';
import { StatusBadge, statusVariants } from '@/components/crud';
import { cn } from '@/lib/utils';
import type { RelatedRef } from '@/components/crud';

export interface TodoListTodo {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string;
    due_date: string | null;
    project: RelatedRef | null;
    goal: RelatedRef | null;
    learning_item: RelatedRef | null;
}

function startOfToday(): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function startOfDay(d: Date): Date {
    const c = new Date(d);
    c.setHours(0, 0, 0, 0);
    return c;
}

interface DueInfo {
    label: string;
    tone: 'overdue' | 'today' | 'upcoming' | 'muted';
}

function dueInfo(dueDate: string, status: string): DueInfo {
    const due = startOfDay(new Date(dueDate));
    const today = startOfToday();
    const formatted = new Date(dueDate).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    });
    const done = status === 'completed' || status === 'cancelled';

    if (done) {
        return { label: formatted, tone: 'muted' };
    }
    if (due.getTime() < today.getTime()) {
        return { label: `Overdue · ${formatted}`, tone: 'overdue' };
    }
    if (due.getTime() === today.getTime()) {
        return { label: 'Due today', tone: 'today' };
    }
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (due.getTime() === tomorrow.getTime()) {
        return { label: 'Due tomorrow', tone: 'upcoming' };
    }
    return { label: `Due ${formatted}`, tone: 'upcoming' };
}

const dueToneClass: Record<DueInfo['tone'], string> = {
    overdue: 'font-medium text-error',
    today: 'font-medium text-tertiary',
    upcoming: 'text-on-surface-variant',
    muted: 'text-on-surface-variant/70',
};

function nextStatus(current: string): string {
    return current === 'completed' ? 'todo' : 'completed';
}

export function TodoStatusToggle({
    todoId,
    status,
    onStatusChange,
    size = 'md',
}: {
    todoId: number;
    status: string;
    onStatusChange?: (status: string) => void;
    size?: 'md' | 'sm';
}) {
    const [current, setCurrent] = useState(status);
    const [pending, setPending] = useState(false);

    useEffect(() => {
        setCurrent(status);
    }, [status]);

    const isCompleted = current === 'completed';
    const isCancelled = current === 'cancelled';
    const isInProgress = current === 'in_progress';

    const handleToggle = () => {
        if (pending) {
            return;
        }
        const previous = current;
        const next = nextStatus(previous);
        setCurrent(next);
        onStatusChange?.(next);
        setPending(true);
        router.patch(
            todos.update(todoId).url,
            { status: next },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => {
                    setCurrent(previous);
                    onStatusChange?.(previous);
                },
                onFinish: () => setPending(false),
            },
        );
    };

    return (
        <button
            type="button"
            onClick={handleToggle}
            disabled={pending}
            aria-pressed={isCompleted}
            aria-label={
                isCompleted ? 'Mark as not completed' : 'Mark as completed'
            }
            title={isCompleted ? 'Mark as not completed' : 'Mark as completed'}
            className={cn(
                'focus-visible:ring-primary focus-visible:ring-offset-surface flex shrink-0 items-center justify-center rounded-full border-2 transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait',
                size === 'md' ? 'size-6' : 'size-5',
                isCompleted
                    ? 'border-primary bg-primary text-on-primary'
                    : isCancelled
                      ? 'border-outline-variant bg-surface-container-highest text-on-surface-variant hover:border-outline'
                      : isInProgress
                        ? 'border-primary bg-primary-container/40 hover:bg-primary-container/60'
                        : 'border-outline hover:border-primary hover:bg-primary/8',
            )}
        >
            {pending ? (
                <Loader2
                    className={cn(
                        'text-on-surface-variant animate-spin',
                        size === 'md' ? 'size-3.5' : 'size-3',
                    )}
                />
            ) : isCompleted ? (
                <Check
                    className={cn(size === 'md' ? 'size-3.5' : 'size-3')}
                    strokeWidth={3}
                />
            ) : isInProgress ? (
                <span className="bg-primary size-2 rounded-full" />
            ) : null}
        </button>
    );
}

function RelatedPill({
    href,
    dotClassName,
    children,
}: {
    href: string;
    dotClassName: string;
    children: React.ReactNode;
}) {
    return (
        <Link
            href={href}
            className="bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest inline-flex max-w-[160px] items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-2 text-[11px] font-medium transition-colors"
        >
            <span
                className={cn('size-1.5 shrink-0 rounded-full', dotClassName)}
            />
            <span className="truncate">{children}</span>
        </Link>
    );
}

function PriorityMeta({ priority }: { priority: string }) {
    if (priority === 'high') {
        return (
            <span className="text-error inline-flex items-center gap-1 font-medium">
                <Flag className="size-3" />
                High
            </span>
        );
    }
    if (priority === 'medium') {
        return (
            <span className="text-tertiary inline-flex items-center gap-1.5">
                <span className="bg-tertiary size-1.5 rounded-full" />
                Medium
            </span>
        );
    }
    return null;
}

export function TodoList({ children }: { children: React.ReactNode }) {
    return <ul className="divide-outline-variant divide-y">{children}</ul>;
}

export function TodoListItem({
    todo,
    selected = false,
    onSelectChange,
}: {
    todo: TodoListTodo;
    selected?: boolean;
    onSelectChange?: (selected: boolean) => void;
}) {
    const [status, setStatus] = useState(todo.status);

    useEffect(() => {
        setStatus(todo.status);
    }, [todo.status]);

    const isDone = status === 'completed' || status === 'cancelled';
    const due = todo.due_date ? dueInfo(todo.due_date, status) : null;
    const showMeta =
        todo.priority !== 'low' ||
        todo.project !== null ||
        todo.goal !== null ||
        todo.learning_item !== null;

    return (
        <li
            onClick={(event) => {
                if ((event.target as HTMLElement).closest('a, button, input')) {
                    return;
                }

                router.visit(todos.show(todo.id).url);
            }}
            className={cn(
                'group hover:bg-on-surface/5 flex cursor-pointer items-center gap-3 px-1 py-3 transition-colors first:pt-1 last:pb-1 sm:rounded-xs',
                isDone && 'opacity-55',
            )}
        >
            {onSelectChange ? (
                <input
                    type="checkbox"
                    checked={selected}
                    onChange={(e) => onSelectChange(e.target.checked)}
                    aria-label={`Select ${todo.title}`}
                    className="accent-primary size-4 shrink-0"
                />
            ) : null}

            <TodoStatusToggle
                todoId={todo.id}
                status={status}
                onStatusChange={setStatus}
            />

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <h3
                        className={cn(
                            'text-body-large text-on-surface truncate',
                            isDone &&
                                'text-on-surface-variant decoration-outline line-through',
                        )}
                    >
                        <Link
                            href={todos.show(todo.id).url}
                            className="focus-visible:ring-primary rounded-xs hover:underline focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {todo.title}
                        </Link>
                    </h3>
                    {status === 'in_progress' || status === 'cancelled' ? (
                        <StatusBadge
                            value={status}
                            variants={statusVariants.todo}
                        />
                    ) : null}
                </div>
                {showMeta ? (
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <PriorityMeta priority={todo.priority} />
                        {todo.project && (
                            <RelatedPill
                                href={projects.show(todo.project.id).url}
                                dotClassName="bg-primary"
                            >
                                {todo.project.title}
                            </RelatedPill>
                        )}
                        {todo.goal && (
                            <RelatedPill
                                href={goals.show(todo.goal.id).url}
                                dotClassName="bg-secondary"
                            >
                                {todo.goal.title}
                            </RelatedPill>
                        )}
                        {todo.learning_item && (
                            <RelatedPill
                                href={
                                    learningItems.show(todo.learning_item.id)
                                        .url
                                }
                                dotClassName="bg-tertiary"
                            >
                                {todo.learning_item.title}
                            </RelatedPill>
                        )}
                    </div>
                ) : null}
            </div>

            <Link
                href={todos.show(todo.id).url}
                aria-label={`Open ${todo.title}`}
                className="focus-visible:ring-primary flex shrink-0 items-center gap-1 rounded-xs focus-visible:ring-2 focus-visible:outline-none"
            >
                {due ? (
                    <span
                        className={cn(
                            'text-body-small inline-flex items-center gap-1 whitespace-nowrap',
                            dueToneClass[due.tone],
                        )}
                    >
                        {due.tone === 'overdue' && (
                            <span className="bg-error size-1.5 animate-pulse rounded-full" />
                        )}
                        <Calendar className="size-3.5" />
                        {due.label}
                    </span>
                ) : null}
                <ChevronRight className="text-on-surface-variant size-5 opacity-30 transition-opacity group-hover:opacity-100 sm:opacity-0" />
            </Link>
        </li>
    );
}

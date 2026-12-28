'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Clock,
    Loader2,
    Trash2,
    TriangleAlert,
} from 'lucide-react';
import notes from '@/routes/notes';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { formatTimeValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface ParentOption {
    id: number;
    title: string;
}

interface NoteRecord {
    id: number;
    title: string;
    content: string;
    project_id: number | null;
    goal_id: number | null;
    learning_item_id: number | null;
    project?: { id: number; title: string } | null;
    goal?: { id: number; title: string } | null;
    learning_item?: { id: number; title: string } | null;
    user?: { id: number; name: string };
    created_at: string;
    updated_at: string;
}

interface Props {
    note: NoteRecord;
    projects: ParentOption[];
    goals: ParentOption[];
    learningItems: ParentOption[];
}

interface FormValues {
    title: string;
    content: string;
    projectId: string;
    goalId: string;
    learningItemId: string;
}

interface NotePayload {
    title: string;
    content: string;
    project_id: number | null;
    goal_id: number | null;
    learning_item_id: number | null;
}

type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error';

function formatNoteDate(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    const date = new Date(value);
    const now = new Date();

    if (date.toDateString() === now.toDateString()) {
        return formatTimeValue(date);
    }

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    });
}

function getCookie(name: string): string {
    const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));

    return match ? decodeURIComponent(match[2]) : '';
}

function buildPayload(values: FormValues): NotePayload {
    return {
        title: values.title,
        content: values.content,
        project_id: values.projectId === '' ? null : Number(values.projectId),
        goal_id: values.goalId === '' ? null : Number(values.goalId),
        learning_item_id:
            values.learningItemId === '' ? null : Number(values.learningItemId),
    };
}

function buildSnapshot(values: FormValues): string {
    return JSON.stringify(buildPayload(values));
}

function valuesFromNote(note: NoteRecord): FormValues {
    return {
        title: note.title ?? '',
        content: note.content ?? '',
        projectId: note.project_id?.toString() ?? '',
        goalId: note.goal_id?.toString() ?? '',
        learningItemId: note.learning_item_id?.toString() ?? '',
    };
}

export default function NotesShow({
    note,
    projects,
    goals,
    learningItems,
}: Props) {
    const initialValues = valuesFromNote(note);

    const [title, setTitle] = useState(initialValues.title);
    const [content, setContent] = useState(initialValues.content);
    const [projectId, setProjectId] = useState(initialValues.projectId);
    const [goalId, setGoalId] = useState(initialValues.goalId);
    const [learningItemId, setLearningItemId] = useState(
        initialValues.learningItemId,
    );
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
    const [fieldErrors, setFieldErrors] = useState<{
        title?: string;
        content?: string;
    }>({});
    const [updatedAt, setUpdatedAt] = useState(note.updated_at ?? '');
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);

    const titleInputRef = useRef<HTMLInputElement>(null);
    const activeNoteIdRef = useRef<number | null>(note.id);
    const latestRef = useRef<FormValues>(initialValues);
    const lastSavedRef = useRef(buildSnapshot(initialValues));
    const saveTimerRef = useRef<number | null>(null);
    const savingRef = useRef(false);
    const pendingSaveRef = useRef(false);

    latestRef.current = {
        title,
        content,
        projectId,
        goalId,
        learningItemId,
    };

    const { delete: destroy, processing: deleting } = useForm({
        _method: 'delete',
    });

    const saveNote = useCallback(
        async (
            noteId: number,
            snapshot: string,
            payload: NotePayload,
            keepalive = false,
        ) => {
            if (savingRef.current) {
                pendingSaveRef.current = true;

                return;
            }

            savingRef.current = true;

            if (activeNoteIdRef.current === noteId) {
                setSaveStatus('saving');
            }

            try {
                const response = await fetch(notes.update(noteId).url, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-XSRF-TOKEN': getCookie('XSRF-TOKEN'),
                    },
                    credentials: 'same-origin',
                    body: JSON.stringify(payload),
                    ...(keepalive ? { keepalive: true } : {}),
                });

                const data = (await response.json().catch(() => null)) as {
                    note?: NoteRecord;
                    saved_at?: string;
                    errors?: Record<string, string[]>;
                } | null;

                if (response.status === 422) {
                    pendingSaveRef.current = false;

                    if (activeNoteIdRef.current === noteId) {
                        setFieldErrors({
                            title: data?.errors?.title?.[0],
                            content: data?.errors?.content?.[0],
                        });
                        setSaveStatus('error');
                    }

                    return;
                }

                if (!response.ok) {
                    throw new Error('Failed to save note');
                }

                if (activeNoteIdRef.current === noteId) {
                    const savedAt = data?.saved_at ?? new Date().toISOString();

                    setFieldErrors({});
                    setUpdatedAt(savedAt);
                    lastSavedRef.current = snapshot;

                    if (buildSnapshot(latestRef.current) === snapshot) {
                        setSaveStatus('saved');
                    } else {
                        setSaveStatus('dirty');
                        pendingSaveRef.current = true;
                    }
                }
            } catch {
                pendingSaveRef.current = false;

                if (activeNoteIdRef.current === noteId) {
                    setSaveStatus('error');
                }
            } finally {
                savingRef.current = false;

                if (pendingSaveRef.current) {
                    pendingSaveRef.current = false;

                    if (activeNoteIdRef.current === noteId) {
                        const latestSnapshot = buildSnapshot(latestRef.current);

                        if (latestSnapshot !== lastSavedRef.current) {
                            void saveNote(
                                noteId,
                                latestSnapshot,
                                buildPayload(latestRef.current),
                                keepalive,
                            );
                        }
                    }
                }
            }
        },
        [],
    );

    const flushSave = useCallback(
        (keepalive = false) => {
            const noteId = activeNoteIdRef.current;

            if (noteId === null) {
                return;
            }

            if (saveTimerRef.current !== null) {
                window.clearTimeout(saveTimerRef.current);
                saveTimerRef.current = null;
            }

            const snapshot = buildSnapshot(latestRef.current);

            if (snapshot === lastSavedRef.current) {
                return;
            }

            if (savingRef.current) {
                pendingSaveRef.current = true;

                return;
            }

            void saveNote(
                noteId,
                snapshot,
                buildPayload(latestRef.current),
                keepalive,
            );
        },
        [saveNote],
    );

    useEffect(() => {
        if (activeNoteIdRef.current === note.id) {
            return;
        }

        activeNoteIdRef.current = note.id;

        const values = valuesFromNote(note);
        setTitle(values.title);
        setContent(values.content);
        setProjectId(values.projectId);
        setGoalId(values.goalId);
        setLearningItemId(values.learningItemId);
        setFieldErrors({});
        setSaveStatus('saved');
        setUpdatedAt(note.updated_at ?? '');
        lastSavedRef.current = buildSnapshot(values);
    }, [note]);

    useEffect(() => {
        if (
            (note.title === '' || note.title === 'Untitled') &&
            note.content.trim() === ''
        ) {
            titleInputRef.current?.focus();
            titleInputRef.current?.select();
        }
        // Only run when the note itself changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [note.id]);

    useEffect(() => {
        if (!activeNoteIdRef.current) {
            return;
        }

        const snapshot = buildSnapshot({
            title,
            content,
            projectId,
            goalId,
            learningItemId,
        });

        if (snapshot === lastSavedRef.current) {
            if (!savingRef.current) {
                setSaveStatus((prev) => (prev === 'error' ? prev : 'saved'));
            }

            return;
        }

        setSaveStatus((prev) =>
            prev === 'saving' || prev === 'error' ? prev : 'dirty',
        );

        if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current);
        }

        saveTimerRef.current = window.setTimeout(() => {
            saveTimerRef.current = null;
            const latestSnapshot = buildSnapshot(latestRef.current);

            if (latestSnapshot === lastSavedRef.current) {
                return;
            }

            void saveNote(
                note.id,
                latestSnapshot,
                buildPayload(latestRef.current),
            );
        }, 700);

        return () => {
            if (saveTimerRef.current !== null) {
                window.clearTimeout(saveTimerRef.current);
                saveTimerRef.current = null;
            }
        };
    }, [title, content, projectId, goalId, learningItemId, note.id, saveNote]);

    useEffect(() => {
        const handlePageHide = () => flushSave(true);
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (buildSnapshot(latestRef.current) !== lastSavedRef.current) {
                event.preventDefault();
                event.returnValue = '';
            }
        };

        window.addEventListener('pagehide', handlePageHide);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('pagehide', handlePageHide);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            flushSave(true);
        };
    }, [flushSave]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 's'
            ) {
                event.preventDefault();
                flushSave();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [flushSave]);

    const handleDelete = () => {
        if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
        }

        activeNoteIdRef.current = null;

        destroy(notes.destroy(note.id).url, {
            onFinish: () => setShowDeleteDialog(false),
        });
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Notes', href: notes.index().url },
        { title: note.title || 'Untitled', href: notes.show(note.id).url },
    ];

    (
        NotesShow as typeof NotesShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    const saveIndicator = (
        <span className="text-body-small inline-flex items-center gap-1.5">
            {saveStatus === 'saving' ? (
                <>
                    <Loader2 className="text-on-surface-variant size-3.5 animate-spin" />
                    <span className="text-on-surface-variant">Saving…</span>
                </>
            ) : saveStatus === 'dirty' ? (
                <span className="text-on-surface-variant">Unsaved changes</span>
            ) : saveStatus === 'error' ? (
                <>
                    <TriangleAlert className="text-error size-3.5" />
                    <span className="text-error">Could not save</span>
                </>
            ) : (
                <>
                    <Check className="text-primary size-3.5" />
                    <span className="text-on-surface-variant">Saved</span>
                </>
            )}
        </span>
    );

    return (
        <>
            <Head title={note.title || 'Untitled'} />
            <div className="bg-surface flex h-[calc(100dvh-4rem)] flex-col">
                <div className="border-outline-variant flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-2">
                        <Button
                            variant="text"
                            size="sm"
                            as={Link}
                            href={notes.index().url}
                            onClick={() => flushSave()}
                            className="-ml-2"
                        >
                            <ArrowLeft className="size-4" />
                            All notes
                        </Button>
                        <span className="text-body-small text-on-surface-variant hidden items-center gap-1.5 sm:inline-flex">
                            <Clock className="size-3.5" />
                            Edited {formatNoteDate(updatedAt)}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        {saveIndicator}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowDeleteDialog(true)}
                            aria-label="Delete note"
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-8">
                    <div className="mx-auto flex min-h-full max-w-3xl flex-col">
                        <input
                            ref={titleInputRef}
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            placeholder="Untitled"
                            maxLength={100}
                            aria-label="Note title"
                            className="text-headline-large text-on-surface placeholder:text-on-surface-variant/40 w-full bg-transparent font-semibold outline-none"
                        />
                        {fieldErrors.title ? (
                            <p className="text-body-small text-error mt-1">
                                {fieldErrors.title}
                            </p>
                        ) : null}

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                            <select
                                value={projectId}
                                onChange={(event) =>
                                    setProjectId(event.target.value)
                                }
                                aria-label="Link to project"
                                className="border-outline-variant bg-surface-container-low text-body-small text-on-surface-variant hover:border-outline focus:border-primary rounded-full border px-3 py-1 transition-colors outline-none"
                            >
                                <option value="">No project</option>
                                {projects.map((project) => (
                                    <option key={project.id} value={project.id}>
                                        {project.title}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={goalId}
                                onChange={(event) =>
                                    setGoalId(event.target.value)
                                }
                                aria-label="Link to goal"
                                className="border-outline-variant bg-surface-container-low text-body-small text-on-surface-variant hover:border-outline focus:border-primary rounded-full border px-3 py-1 transition-colors outline-none"
                            >
                                <option value="">No goal</option>
                                {goals.map((goal) => (
                                    <option key={goal.id} value={goal.id}>
                                        {goal.title}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={learningItemId}
                                onChange={(event) =>
                                    setLearningItemId(event.target.value)
                                }
                                aria-label="Link to learning item"
                                className="border-outline-variant bg-surface-container-low text-body-small text-on-surface-variant hover:border-outline focus:border-primary rounded-full border px-3 py-1 transition-colors outline-none"
                            >
                                <option value="">No learning item</option>
                                {learningItems.map((learningItem) => (
                                    <option
                                        key={learningItem.id}
                                        value={learningItem.id}
                                    >
                                        {learningItem.title}
                                    </option>
                                ))}
                            </select>
                            <span className="text-body-small text-on-surface-variant/80">
                                Created {formatNoteDate(note.created_at)}
                                {note.user ? ` · ${note.user.name}` : ''}
                            </span>
                        </div>

                        <div className="mt-5 flex-1">
                            <MarkdownEditor
                                id={`note-content-${note.id}`}
                                variant="plain"
                                value={content}
                                onChange={setContent}
                                error={fieldErrors.content}
                                placeholder="Start writing…"
                                height={360}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                isOpen={showDeleteDialog}
                onClose={() => setShowDeleteDialog(false)}
                onConfirm={handleDelete}
                title="Delete Note"
                description="Are you sure you want to delete this note? This action cannot be undone."
                confirmText="Delete"
                variant="destructive"
                isLoading={deleting}
            />
        </>
    );
}

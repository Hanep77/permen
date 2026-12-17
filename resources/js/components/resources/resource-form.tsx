'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import resources from '@/routes/resources';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Select } from '@/components/ui/select';
import { FormActions } from '@/components/ui/form-actions';
import type { LookupOption } from '@/hooks/use-lookup-options';

export interface ResourceRecord {
    id: number;
    project_id: number | null;
    goal_id: number | null;
    learning_item_id: number | null;
    title: string;
    description: string;
    url: string;
    type: string;
}

interface ResourceParentPreset {
    project?: LookupOption | null;
    goal?: LookupOption | null;
    learningItem?: LookupOption | null;
}

interface ResourceFormProps {
    mode: 'create' | 'edit';
    resource?: ResourceRecord;
    projects?: LookupOption[];
    goals?: LookupOption[];
    learningItems?: LookupOption[];
    preset?: ResourceParentPreset;
    redirectMode?: 'back' | 'show' | 'parent';
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
    editorHeight?: number;
    optionsLoading?: boolean;
    optionsError?: boolean;
}

interface FormValues {
    project_id: string;
    goal_id: string;
    learning_item_id: string;
    title: string;
    description: string;
    url: string;
    type: string;
}

const typeOptions = [
    { value: 'book', label: 'Book' },
    { value: 'course', label: 'Course' },
    { value: 'tutorial', label: 'Tutorial' },
    { value: 'paper', label: 'Paper' },
    { value: 'article', label: 'Article' },
    { value: 'video', label: 'Video' },
    { value: 'documentation', label: 'Documentation' },
    { value: 'website', label: 'Website' },
    { value: 'other', label: 'Other' },
];

function buildInitial(
    mode: 'create' | 'edit',
    resource?: ResourceRecord,
    preset?: ResourceParentPreset,
): FormValues {
    if (mode === 'edit' && resource) {
        return {
            project_id: resource.project_id?.toString() ?? '',
            goal_id: resource.goal_id?.toString() ?? '',
            learning_item_id: resource.learning_item_id?.toString() ?? '',
            title: resource.title,
            description: resource.description,
            url: resource.url,
            type: resource.type,
        };
    }

    return {
        project_id: preset?.project?.id.toString() ?? '',
        goal_id: preset?.goal?.id.toString() ?? '',
        learning_item_id: preset?.learningItem?.id.toString() ?? '',
        title: '',
        description: '',
        url: '',
        type: 'article',
    };
}

function buildParentOptions(
    items: LookupOption[],
    fallback: LookupOption | null | undefined,
    emptyLabel: string,
) {
    const merged = [...items];

    if (fallback && !merged.some((item) => item.id === fallback.id)) {
        merged.unshift(fallback);
    }

    return [
        { value: '', label: emptyLabel },
        ...merged.map((item) => ({
            value: item.id.toString(),
            label: item.title,
        })),
    ];
}

export function ResourceForm({
    mode,
    resource,
    projects = [],
    goals = [],
    learningItems = [],
    preset,
    redirectMode = 'parent',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
    optionsLoading = false,
    optionsError = false,
}: ResourceFormProps) {
    const [initial] = useState<FormValues>(() =>
        buildInitial(mode, resource, preset),
    );
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (mode === 'edit' && resource) {
            put(resources.update(resource.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        const context =
            data.project_id !== ''
                ? 'project'
                : data.goal_id !== ''
                  ? 'goal'
                  : data.learning_item_id !== ''
                    ? 'learning_item'
                    : 'independent';

        transform((values) => ({ ...values, context, redirect: redirectMode }));
        post(resources.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-3">
                <p className="text-label-large text-on-surface-variant">
                    Link to (optional)
                </p>
                {optionsLoading ? (
                    <p className="text-body-small text-on-surface-variant">
                        Loading projects, goals and learning items…
                    </p>
                ) : null}
                {optionsError ? (
                    <p className="text-body-small text-error">
                        Could not load link options. You can still save this
                        resource.
                    </p>
                ) : null}
                <Select
                    label="Project"
                    value={data.project_id}
                    onChange={(event) =>
                        setData('project_id', event.target.value)
                    }
                    options={buildParentOptions(
                        projects,
                        preset?.project,
                        'No project',
                    )}
                    disabled={optionsLoading}
                    error={errors.project_id}
                />
                <Select
                    label="Goal"
                    value={data.goal_id}
                    onChange={(event) => setData('goal_id', event.target.value)}
                    options={buildParentOptions(goals, preset?.goal, 'No goal')}
                    disabled={optionsLoading}
                    error={errors.goal_id}
                />
                <Select
                    label="Learning Item"
                    value={data.learning_item_id}
                    onChange={(event) =>
                        setData('learning_item_id', event.target.value)
                    }
                    options={buildParentOptions(
                        learningItems,
                        preset?.learningItem,
                        'No learning item',
                    )}
                    disabled={optionsLoading}
                    error={errors.learning_item_id}
                />
            </div>

            <Input
                label="Title"
                value={data.title}
                onChange={(event) => setData('title', event.target.value)}
                error={errors.title}
                placeholder="Enter resource title"
                maxLength={100}
                required
            />

            <MarkdownEditor
                label="Description"
                value={data.description}
                onChange={(value) => setData('description', value)}
                error={errors.description}
                placeholder="Describe the resource"
                height={editorHeight}
                required
            />

            <Input
                label="URL"
                type="url"
                value={data.url}
                onChange={(event) => setData('url', event.target.value)}
                error={errors.url}
                placeholder="https://example.com"
                required
            />

            <Select
                label="Type"
                value={data.type}
                onChange={(event) => setData('type', event.target.value)}
                options={typeOptions}
                error={errors.type}
                required
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Resource')
                }
                processingLabel={
                    processingLabel ??
                    (mode === 'edit' ? 'Saving...' : 'Creating...')
                }
                cancelHref={cancelHref}
                onCancel={onCancel}
                sticky={stickyActions}
            />
        </form>
    );
}

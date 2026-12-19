import { Head, useForm } from '@inertiajs/react';
import { Download, FileJson, Upload } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { edit, exportMethod, importMethod } from '@/routes/data';

interface Props {
    counts: Record<string, number>;
    totalRecords: number;
}

const entityLabels: Record<string, string> = {
    goals: 'Goals',
    projects: 'Projects',
    learning_items: 'Learning items',
    notes: 'Notes',
    resources: 'Resources',
    todos: 'Todos',
    opportunities: 'Opportunities',
    schedules: 'Schedules',
    events: 'Events',
    journal_entries: 'Journal entries',
    habits: 'Habits',
    question_banks: 'Question banks',
    transactions: 'Transactions',
    people: 'People',
    inbox_items: 'Inbox items',
};

export default function Data({ counts, totalRecords }: Props) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { data, setData, post, processing, errors, progress, reset } =
        useForm<{ backup: File | null }>({
            backup: null,
        });

    const submitImport = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        post(importMethod.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset('backup');

                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    };

    const countEntries = Object.entries(counts).filter(
        ([key]) => key in entityLabels,
    );
    const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
        countEntries.map(([key]) => key),
    );

    const allSelected =
        countEntries.length > 0 &&
        selectedCategories.length === countEntries.length;

    const toggleCategory = (key: string) => {
        setSelectedCategories((current) =>
            current.includes(key)
                ? current.filter((item) => item !== key)
                : [...current, key],
        );
    };

    const toggleAll = () => {
        setSelectedCategories(
            allSelected ? [] : countEntries.map(([key]) => key),
        );
    };

    const exportParams = new URLSearchParams();

    selectedCategories.forEach((category) => {
        exportParams.append('sections[]', category);
    });

    const exportUrl = exportParams.toString()
        ? `${exportMethod.url()}?${exportParams.toString()}`
        : exportMethod.url();

    return (
        <>
            <Head title="Data settings" />

            <h1 className="sr-only">Data settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Backup & restore"
                    description="Export your workspace to a JSON file or import a previous backup"
                />

                <Card variant="outlined">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Download className="size-5" />
                            Export backup
                        </CardTitle>
                        <CardDescription>
                            Choose which categories to include, then download
                            them as a single JSON file. Deleted items are not
                            included.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-body-medium text-on-surface-variant">
                                {totalRecords} active{' '}
                                {totalRecords === 1 ? 'record' : 'records'} in
                                this workspace.
                            </p>
                            {countEntries.length > 0 ? (
                                <button
                                    type="button"
                                    onClick={toggleAll}
                                    className="text-label-large text-primary hover:underline"
                                    data-test="toggle-all-categories"
                                >
                                    {allSelected ? 'Clear all' : 'Select all'}
                                </button>
                            ) : null}
                        </div>

                        {countEntries.length > 0 ? (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {countEntries.map(([key, count]) => {
                                    const isSelected =
                                        selectedCategories.includes(key);

                                    return (
                                        <label
                                            key={key}
                                            className={cn(
                                                'flex cursor-pointer items-center justify-between gap-3 rounded-sm border px-3 py-2 transition',
                                                isSelected
                                                    ? 'border-primary bg-secondary-container/40'
                                                    : 'border-outline-variant bg-surface hover:bg-on-surface/5',
                                            )}
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() =>
                                                        toggleCategory(key)
                                                    }
                                                    className="accent-primary size-4 shrink-0"
                                                    data-test={`category-${key}`}
                                                />
                                                <span className="text-body-medium text-on-surface truncate">
                                                    {entityLabels[key]}
                                                </span>
                                            </span>
                                            <span className="text-label-large text-on-surface-variant">
                                                {count}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        ) : null}

                        <p className="text-body-small text-on-surface-variant">
                            Only selected categories are included. Links to
                            unselected categories are left out.
                        </p>

                        {selectedCategories.length > 0 ? (
                            <a
                                href={exportUrl}
                                download
                                className="bg-primary text-label-large text-on-primary focus-visible:ring-primary focus-visible:ring-offset-surface inline-flex h-10 items-center justify-center gap-2 rounded-full px-6 font-medium transition-all duration-200 hover:brightness-[1.08] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
                                data-test="export-backup-button"
                            >
                                <Download className="size-[18px]" />
                                Export selected ({selectedCategories.length})
                            </a>
                        ) : (
                            <Button
                                type="button"
                                disabled
                                data-test="export-backup-button"
                            >
                                <Download className="size-[18px]" />
                                Export selected
                            </Button>
                        )}
                    </CardContent>
                </Card>

                <Card variant="outlined">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Upload className="size-5" />
                            Import backup
                        </CardTitle>
                        <CardDescription>
                            Import a PERMEN JSON backup. New records are added
                            to your workspace, existing records are skipped, and
                            nothing is deleted.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={submitImport}
                            className="space-y-4"
                            data-test="import-backup-form"
                        >
                            <div className="space-y-2">
                                <label htmlFor="backup" className="form-label">
                                    Backup file
                                </label>
                                <input
                                    ref={fileInputRef}
                                    id="backup"
                                    name="backup"
                                    type="file"
                                    accept=".json,application/json"
                                    required
                                    onChange={(event) =>
                                        setData(
                                            'backup',
                                            event.target.files?.[0] ?? null,
                                        )
                                    }
                                    className="border-outline text-body-medium text-on-surface file:bg-secondary-container file:text-label-large file:text-on-secondary-container hover:border-on-surface focus-visible:ring-primary block w-full cursor-pointer rounded-xs border bg-transparent file:mr-4 file:cursor-pointer file:border-0 file:px-4 file:py-3 focus:outline-none focus-visible:ring-2"
                                />
                                <p className="text-body-small text-on-surface-variant flex items-center gap-1.5">
                                    <FileJson className="size-4" />
                                    Select a JSON file exported from PERMEN.
                                </p>
                                <InputError message={errors.backup} />
                            </div>

                            {progress ? (
                                <div className="bg-surface-container-high h-1 w-full overflow-hidden rounded-full">
                                    <div
                                        className="bg-primary h-full transition-all"
                                        style={{
                                            width: `${progress.percentage ?? 0}%`,
                                        }}
                                    />
                                </div>
                            ) : null}

                            <Button
                                type="submit"
                                disabled={processing || data.backup === null}
                                data-test="import-backup-button"
                            >
                                <Upload className="size-[18px]" />
                                {processing ? 'Importing...' : 'Import backup'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

Data.layout = {
    breadcrumbs: [
        {
            title: 'Data settings',
            href: edit(),
        },
    ],
};

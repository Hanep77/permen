'use client';

import learningItems from '@/routes/learning-items';
import notes from '@/routes/notes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import {
    CrudList,
    CrudListItem,
    CrudPagination,
    ItemTitle,
    type Paginated,
} from '@/components/crud';
import {
    LearningItemLayout,
    type LearningItemSummary,
} from '@/components/learning-items/learning-item-layout';
import { NewNoteButton } from '@/components/notes/new-note-button';
import type { BreadcrumbItem } from '@/types/navigation';

interface Note {
    id: number;
    title: string;
    created_at: string;
}

interface Props {
    learningItem: LearningItemSummary;
    notes: Paginated<Note>;
}

export default function LearningItemNotes({
    learningItem,
    notes: notesData,
}: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Learning Items', href: learningItems.index().url },
        {
            title: learningItem.title,
            href: learningItems.show(learningItem.id).url,
        },
        { title: 'Notes', href: learningItems.notes(learningItem.id).url },
    ];

    (
        LearningItemNotes as typeof LearningItemNotes & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <LearningItemLayout learningItem={learningItem} activeTab="notes">
            <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
                    <CardTitle>Notes</CardTitle>
                    <NewNoteButton
                        learningItemId={learningItem.id}
                        label="Add Note"
                    />
                </CardHeader>
                <CardContent>
                    {notesData.data.length === 0 ? (
                        <EmptyState title="No notes yet" />
                    ) : (
                        <CrudList>
                            {notesData.data.map((note) => (
                                <CrudListItem
                                    key={note.id}
                                    href={notes.show(note.id).url}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <ItemTitle>{note.title}</ItemTitle>
                                        <span className="text-body-small text-on-surface-variant">
                                            {new Date(
                                                note.created_at,
                                            ).toLocaleDateString()}
                                        </span>
                                    </div>
                                </CrudListItem>
                            ))}
                        </CrudList>
                    )}
                    <CrudPagination links={notesData.links} />
                </CardContent>
            </Card>
        </LearningItemLayout>
    );
}

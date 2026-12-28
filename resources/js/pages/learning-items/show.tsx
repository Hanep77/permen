'use client';

import {
    Book,
    BookOpen,
    Calendar,
    CheckCircle2,
    FileText,
    GraduationCap,
    Play,
} from 'lucide-react';
import learningItems from '@/routes/learning-items';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MarkdownContent } from '@/components/ui/markdown-content';
import {
    LearningItemLayout,
    type LearningItemSummary,
} from '@/components/learning-items/learning-item-layout';
import { NewTodoButton } from '@/components/todos/todo-drawer';
import { NewResourceButton } from '@/components/resources/resource-drawer';
import { NewNoteButton } from '@/components/notes/new-note-button';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    learningItem: LearningItemSummary;
}

function getTypeIcon(type: string) {
    switch (type) {
        case 'book':
            return <Book className="size-4" />;
        case 'course':
            return <GraduationCap className="size-4" />;
        case 'video':
        case 'tutorial':
            return <Play className="size-4" />;
        case 'paper':
        case 'article':
            return <FileText className="size-4" />;
        default:
            return <BookOpen className="size-4" />;
    }
}

function formatType(type: string) {
    return type.charAt(0).toUpperCase() + type.slice(1);
}

export default function LearningItemsShow({ learningItem }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Learning Items', href: learningItems.index().url },
        {
            title: learningItem.title,
            href: learningItems.show(learningItem.id).url,
        },
    ];

    (
        LearningItemsShow as typeof LearningItemsShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <LearningItemLayout learningItem={learningItem} activeTab="overview">
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Description</CardTitle>
                            <Badge
                                variant={
                                    learningItem.completed_at
                                        ? 'success'
                                        : 'default'
                                }
                            >
                                {learningItem.completed_at
                                    ? 'Completed'
                                    : 'In Progress'}
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            <MarkdownContent
                                content={learningItem.description}
                            />
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-on-surface-variant text-sm">
                                        Current Status
                                    </span>
                                    <Badge
                                        variant={
                                            learningItem.completed_at
                                                ? 'success'
                                                : 'default'
                                        }
                                        className="px-3 py-1 text-base"
                                    >
                                        {learningItem.completed_at
                                            ? 'Completed'
                                            : 'In Progress'}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-on-surface-variant text-sm">
                                        Type
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                                        {getTypeIcon(learningItem.type)}
                                        {formatType(learningItem.type)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-on-surface-variant text-sm">
                                        Started
                                    </span>
                                    <span className="text-sm font-medium">
                                        <Calendar className="mr-1 inline size-4" />
                                        {new Date(
                                            learningItem.start_at,
                                        ).toLocaleDateString()}
                                    </span>
                                </div>
                                {learningItem.completed_at && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-on-surface-variant text-sm">
                                            Completed
                                        </span>
                                        <span className="text-sm font-medium">
                                            <CheckCircle2 className="mr-1 inline size-4" />
                                            {new Date(
                                                learningItem.completed_at,
                                            ).toLocaleDateString()}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Quick Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <NewNoteButton
                                learningItemId={learningItem.id}
                                label="Add Note"
                                className="w-full justify-start"
                            />
                            <NewTodoButton
                                preset={{
                                    learningItem: {
                                        id: learningItem.id,
                                        title: learningItem.title,
                                    },
                                }}
                                variant="outline"
                                label="Add Todo"
                                className="w-full justify-start"
                            />
                            <NewResourceButton
                                preset={{
                                    learningItem: {
                                        id: learningItem.id,
                                        title: learningItem.title,
                                    },
                                }}
                                variant="outline"
                                label="Add Resource"
                                className="w-full justify-start"
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </LearningItemLayout>
    );
}

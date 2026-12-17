'use client';

import { Calendar, Clock, Target } from 'lucide-react';
import goals from '@/routes/goals';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { GoalLayout, type GoalSummary } from '@/components/goals/goal-layout';
import { NewTodoButton } from '@/components/todos/todo-drawer';
import { NewNoteButton } from '@/components/notes/new-note-button';
import { NewProjectButton } from '@/components/projects/project-drawer';
import { NewOpportunityButton } from '@/components/opportunities/opportunity-drawer';
import { NewResourceButton } from '@/components/resources/resource-drawer';
import { NewLearningItemButton } from '@/components/learning-items/learning-item-drawer';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    goal: GoalSummary;
}

function getStatusVariant(status: string) {
    switch (status) {
        case 'active':
            return 'default';
        case 'completed':
            return 'success';
        case 'abandoned':
            return 'destructive';
        default:
            return 'secondary';
    }
}

export default function GoalsShow({ goal }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Goals', href: goals.index().url },
        { title: goal.title, href: goals.show(goal.id).url },
    ];

    (
        GoalsShow as typeof GoalsShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <GoalLayout goal={goal} activeTab="overview">
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Description</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <MarkdownContent content={goal.description} />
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
                                        variant={getStatusVariant(goal.status)}
                                        className="px-3 py-1 text-base"
                                    >
                                        {goal.status.charAt(0).toUpperCase() +
                                            goal.status.slice(1)}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-on-surface-variant text-sm">
                                        Start Date
                                    </span>
                                    <span className="text-sm font-medium">
                                        <Calendar className="mr-1 inline size-4" />
                                        {new Date(
                                            goal.start_date,
                                        ).toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-on-surface-variant text-sm">
                                        Target Date
                                    </span>
                                    <span className="text-sm font-medium">
                                        <Target className="mr-1 inline size-4" />
                                        {new Date(
                                            goal.target_date,
                                        ).toLocaleDateString()}
                                    </span>
                                </div>
                                {goal.completed_at && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-on-surface-variant text-sm">
                                            Completed At
                                        </span>
                                        <span className="text-sm font-medium">
                                            <Clock className="mr-1 inline size-4" />
                                            {new Date(
                                                goal.completed_at,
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
                            <NewProjectButton
                                presetGoal={{ id: goal.id, title: goal.title }}
                                label="Add Project"
                                className="w-full justify-start"
                            />
                            <NewOpportunityButton
                                presetGoal={{ id: goal.id, title: goal.title }}
                                variant="outline"
                                label="Add Opportunity"
                                className="w-full justify-start"
                            />
                            <NewNoteButton
                                goalId={goal.id}
                                variant="outline"
                                label="Add Note"
                                className="w-full justify-start"
                            />
                            <NewResourceButton
                                preset={{
                                    goal: { id: goal.id, title: goal.title },
                                }}
                                variant="outline"
                                label="Add Resource"
                                className="w-full justify-start"
                            />
                            <NewTodoButton
                                preset={{
                                    goal: { id: goal.id, title: goal.title },
                                }}
                                variant="outline"
                                label="Add Todo"
                                className="w-full justify-start"
                            />
                            <NewLearningItemButton
                                presetGoal={{ id: goal.id, title: goal.title }}
                                variant="outline"
                                label="Add Learning Item"
                                className="w-full justify-start"
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </GoalLayout>
    );
}

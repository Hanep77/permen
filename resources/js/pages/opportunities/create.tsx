'use client';

import { Head } from '@inertiajs/react';
import opportunities from '@/routes/opportunities';
import goals from '@/routes/goals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OpportunityForm } from '@/components/opportunities/opportunity-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    goals: LookupOption[];
    preset: {
        goal: LookupOption | null;
    };
}

export default function OpportunitiesCreate({
    preset,
    goals: goalsList,
}: Props) {
    const presetGoal = preset.goal;
    const backHref = presetGoal
        ? goals.show(presetGoal.id).url
        : opportunities.index().url;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        presetGoal
            ? { title: presetGoal.title, href: goals.show(presetGoal.id).url }
            : { title: 'Opportunities', href: opportunities.index().url },
        { title: 'Create', href: opportunities.create().url },
    ];

    (
        OpportunitiesCreate as typeof OpportunitiesCreate & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title="Create Opportunity" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Create Opportunity
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Track a new potential opportunity
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Opportunity Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <OpportunityForm
                            mode="create"
                            goals={goalsList}
                            presetGoal={presetGoal}
                            cancelHref={backHref}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

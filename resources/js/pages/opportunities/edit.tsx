'use client';

import { Head } from '@inertiajs/react';
import opportunities from '@/routes/opportunities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    OpportunityForm,
    type OpportunityRecord,
} from '@/components/opportunities/opportunity-form';
import type { LookupOption } from '@/hooks/use-lookup-options';
import type { BreadcrumbItem } from '@/types/navigation';

export default function OpportunitiesEdit({
    opportunity,
    goals,
}: {
    opportunity: OpportunityRecord;
    goals: LookupOption[];
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Opportunities', href: opportunities.index().url },
        {
            title: opportunity.title,
            href: opportunities.show(opportunity.id).url,
        },
        { title: 'Edit', href: opportunities.edit(opportunity.id).url },
    ];

    (
        OpportunitiesEdit as typeof OpportunitiesEdit & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={`Edit ${opportunity.title}`} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-headline-small text-on-surface">
                        Edit Opportunity
                    </h1>
                    <p className="text-on-surface-variant mt-1 text-sm">
                        Update your opportunity details
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Opportunity Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <OpportunityForm
                            mode="edit"
                            opportunity={opportunity}
                            goals={goals}
                            cancelHref={opportunities.show(opportunity.id).url}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

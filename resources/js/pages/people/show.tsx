'use client';

import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Calendar, Cake, Edit, Mail, Phone, Trash2 } from 'lucide-react';
import people from '@/routes/people';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MarkdownContent } from '@/components/ui/markdown-content';
import { formatDateOnlyValue } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface Props {
    person: {
        id: number;
        name: string;
        relationship: string | null;
        email: string | null;
        phone: string | null;
        birthday: string | null;
        last_contacted_at: string | null;
        notes: string | null;
        contacts: Array<{ id: number; label: string; value: string }>;
        user: { name: string };
        created_at: string;
        updated_at: string;
    };
}

export default function PeopleShow({ person }: Props) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { delete: destroy, processing } = useForm({ _method: 'delete' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'People', href: people.index().url },
        { title: person.name, href: people.show(person.id).url },
    ];

    (
        PeopleShow as typeof PeopleShow & {
            layout: { breadcrumbs: BreadcrumbItem[] };
        }
    ).layout = {
        breadcrumbs,
    };

    return (
        <>
            <Head title={person.name} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-headline-small text-on-surface">
                                {person.name}
                            </h1>
                            {person.relationship ? (
                                <Badge variant="outline">
                                    {person.relationship}
                                </Badge>
                            ) : null}
                        </div>
                        <p className="text-on-surface-variant mt-1 text-sm">
                            Added by {person.user.name} ·{' '}
                            {new Date(person.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            as={Link}
                            href={people.edit(person.id).url}
                        >
                            <Edit className="size-4" />
                            Edit
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setShowDeleteDialog(true)}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {person.notes ? (
                                    <MarkdownContent content={person.notes} />
                                ) : (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No notes provided.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Contact</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Email
                                    </span>
                                    {person.email ? (
                                        <a
                                            href={`mailto:${person.email}`}
                                            className="text-primary text-right text-sm font-medium hover:underline"
                                        >
                                            <Mail className="mr-1 inline size-4" />
                                            {person.email}
                                        </a>
                                    ) : (
                                        <span className="text-on-surface-variant text-sm">
                                            —
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Phone
                                    </span>
                                    {person.phone ? (
                                        <a
                                            href={`tel:${person.phone}`}
                                            className="text-primary text-right text-sm font-medium hover:underline"
                                        >
                                            <Phone className="mr-1 inline size-4" />
                                            {person.phone}
                                        </a>
                                    ) : (
                                        <span className="text-on-surface-variant text-sm">
                                            —
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Birthday
                                    </span>
                                    <span className="text-right text-sm font-medium">
                                        <Cake className="mr-1 inline size-4" />
                                        {person.birthday
                                            ? formatDateOnlyValue(
                                                  person.birthday,
                                              )
                                            : '—'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-on-surface-variant text-sm">
                                        Last contacted
                                    </span>
                                    <span className="text-right text-sm font-medium">
                                        <Calendar className="mr-1 inline size-4" />
                                        {person.last_contacted_at
                                            ? formatDateOnlyValue(
                                                  person.last_contacted_at,
                                              )
                                            : '—'}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Additional Contacts</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {person.contacts.length === 0 ? (
                                    <p className="text-body-medium text-on-surface-variant">
                                        No additional contacts.
                                    </p>
                                ) : (
                                    <div className="space-y-4">
                                        {person.contacts.map((contact) => (
                                            <div
                                                key={contact.id}
                                                className="flex items-start justify-between gap-3"
                                            >
                                                <span className="text-on-surface-variant shrink-0 text-sm">
                                                    {contact.label}
                                                </span>
                                                {/^https?:\/\//i.test(
                                                    contact.value,
                                                ) ? (
                                                    <a
                                                        href={contact.value}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary min-w-0 text-right text-sm font-medium break-all hover:underline"
                                                    >
                                                        {contact.value}
                                                    </a>
                                                ) : (
                                                    <span className="min-w-0 text-right text-sm font-medium break-all">
                                                        {contact.value}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    onClose={() => setShowDeleteDialog(false)}
                    onConfirm={() => destroy(people.destroy(person.id).url)}
                    title="Delete Person"
                    description="Are you sure you want to delete this person? You can undo this action from the toast."
                    confirmText="Delete"
                    variant="destructive"
                    isLoading={processing}
                />
            </div>
        </>
    );
}

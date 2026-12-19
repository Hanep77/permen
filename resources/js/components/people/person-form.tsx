'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import people from '@/routes/people';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { FormActions } from '@/components/ui/form-actions';
import { toDateInputValue } from '@/lib/utils';

export interface PersonContactRecord {
    id?: number;
    label: string;
    value: string;
}

export interface PersonRecord {
    id: number;
    name: string;
    relationship: string | null;
    email: string | null;
    phone: string | null;
    birthday: string | null;
    last_contacted_at: string | null;
    notes: string | null;
    contacts?: PersonContactRecord[];
}

interface PersonFormProps {
    mode: 'create' | 'edit';
    person?: PersonRecord;
    redirectMode?: 'back' | 'show';
    cancelHref?: string;
    onCancel?: () => void;
    onSuccess?: () => void;
    onDirtyChange?: (dirty: boolean) => void;
    submitLabel?: string;
    processingLabel?: string;
    stickyActions?: boolean;
    editorHeight?: number;
}

interface FormValues {
    name: string;
    relationship: string;
    email: string;
    phone: string;
    birthday: string;
    last_contacted_at: string;
    notes: string;
    contacts: Array<{ label: string; value: string }>;
}

function buildInitial(
    mode: 'create' | 'edit',
    person?: PersonRecord,
): FormValues {
    if (mode === 'edit' && person) {
        return {
            name: person.name,
            relationship: person.relationship ?? '',
            email: person.email ?? '',
            phone: person.phone ?? '',
            birthday: toDateInputValue(person.birthday),
            last_contacted_at: toDateInputValue(person.last_contacted_at),
            notes: person.notes ?? '',
            contacts: (person.contacts ?? []).map((contact) => ({
                label: contact.label,
                value: contact.value,
            })),
        };
    }

    return {
        name: '',
        relationship: '',
        email: '',
        phone: '',
        birthday: '',
        last_contacted_at: '',
        notes: '',
        contacts: [],
    };
}

export function PersonForm({
    mode,
    person,
    redirectMode = 'show',
    cancelHref,
    onCancel,
    onSuccess,
    onDirtyChange,
    submitLabel,
    processingLabel,
    stickyActions = false,
    editorHeight = 180,
}: PersonFormProps) {
    const [initial] = useState<FormValues>(() => buildInitial(mode, person));
    const { data, setData, post, put, processing, errors, transform } =
        useForm<FormValues>(initial);

    const isDirty = JSON.stringify(data) !== JSON.stringify(initial);
    const contactErrors = errors as Partial<Record<string, string>>;

    useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const addContact = () => {
        setData('contacts', [...data.contacts, { label: '', value: '' }]);
    };

    const updateContact = (
        index: number,
        field: 'label' | 'value',
        value: string,
    ) => {
        setData(
            'contacts',
            data.contacts.map((contact, contactIndex) =>
                contactIndex === index
                    ? { ...contact, [field]: value }
                    : contact,
            ),
        );
    };

    const removeContact = (index: number) => {
        setData(
            'contacts',
            data.contacts.filter((_, contactIndex) => contactIndex !== index),
        );
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        transform((values) => ({
            ...values,
            relationship:
                values.relationship.trim() === ''
                    ? null
                    : values.relationship.trim(),
            email: values.email.trim() === '' ? null : values.email.trim(),
            phone: values.phone.trim() === '' ? null : values.phone.trim(),
            birthday: values.birthday === '' ? null : values.birthday,
            last_contacted_at:
                values.last_contacted_at === ''
                    ? null
                    : values.last_contacted_at,
            notes: values.notes === '' ? null : values.notes,
            contacts: values.contacts
                .filter(
                    (contact) =>
                        contact.label.trim() !== '' ||
                        contact.value.trim() !== '',
                )
                .map((contact) => ({
                    label: contact.label.trim(),
                    value: contact.value.trim(),
                })),
            ...(mode === 'create' ? { redirect: redirectMode } : {}),
        }));

        if (mode === 'edit' && person) {
            put(people.update(person.id).url, {
                preserveScroll: true,
                onSuccess: () => onSuccess?.(),
            });

            return;
        }

        post(people.store().url, {
            preserveScroll: true,
            onSuccess: () => onSuccess?.(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Name"
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                    error={errors.name}
                    placeholder="e.g. Jane Doe"
                    maxLength={100}
                    required
                />
                <Input
                    label="Relationship"
                    value={data.relationship}
                    onChange={(event) =>
                        setData('relationship', event.target.value)
                    }
                    error={errors.relationship}
                    placeholder="e.g. Friend, Mentor"
                    maxLength={100}
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Email"
                    type="email"
                    value={data.email}
                    onChange={(event) => setData('email', event.target.value)}
                    error={errors.email}
                    placeholder="jane@example.com"
                />
                <Input
                    label="Phone"
                    type="tel"
                    value={data.phone}
                    onChange={(event) => setData('phone', event.target.value)}
                    error={errors.phone}
                    placeholder="+1 555 123 4567"
                    maxLength={50}
                />
            </div>

            <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-label-medium text-on-surface-variant">
                            Additional Contacts
                        </p>
                        <p className="text-body-small text-on-surface-variant">
                            Add social profiles, messaging handles, websites, or
                            anything else.
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addContact}
                    >
                        <Plus className="size-4" />
                        Add contact
                    </Button>
                </div>

                {data.contacts.length === 0 ? (
                    <p className="text-body-medium text-on-surface-variant">
                        No additional contacts yet.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {data.contacts.map((contact, index) => (
                            <div
                                key={index}
                                className="grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-start"
                            >
                                <Input
                                    id={`person-contact-label-${index}`}
                                    aria-label="Contact label"
                                    value={contact.label}
                                    onChange={(event) =>
                                        updateContact(
                                            index,
                                            'label',
                                            event.target.value,
                                        )
                                    }
                                    error={
                                        contactErrors[`contacts.${index}.label`]
                                    }
                                    placeholder="e.g. Instagram"
                                    maxLength={50}
                                />
                                <Input
                                    id={`person-contact-value-${index}`}
                                    aria-label="Contact value"
                                    value={contact.value}
                                    onChange={(event) =>
                                        updateContact(
                                            index,
                                            'value',
                                            event.target.value,
                                        )
                                    }
                                    error={
                                        contactErrors[`contacts.${index}.value`]
                                    }
                                    placeholder="e.g. @username or https://..."
                                    maxLength={255}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="sm:mt-1"
                                    onClick={() => removeContact(index)}
                                    aria-label={`Remove contact ${index + 1}`}
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Birthday"
                    type="date"
                    value={data.birthday}
                    onChange={(event) =>
                        setData('birthday', event.target.value)
                    }
                    error={errors.birthday}
                />
                <Input
                    label="Last Contacted"
                    type="date"
                    value={data.last_contacted_at}
                    onChange={(event) =>
                        setData('last_contacted_at', event.target.value)
                    }
                    error={errors.last_contacted_at}
                />
            </div>

            <MarkdownEditor
                label="Notes"
                value={data.notes}
                onChange={(value) => setData('notes', value)}
                error={errors.notes}
                placeholder="Add notes about this person... (optional)"
                height={editorHeight}
            />

            <FormActions
                processing={processing}
                submitLabel={
                    submitLabel ??
                    (mode === 'edit' ? 'Save Changes' : 'Create Person')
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

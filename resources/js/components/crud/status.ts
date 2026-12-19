'use client';

import type { BadgeProps } from '@/components/ui/badge';
import type { FilterOption } from './types';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

export function formatLabel(value: string): string {
    return value.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}

export function variantFor(
    value: string,
    map: Record<string, BadgeVariant>,
    fallback: BadgeVariant = 'secondary',
): BadgeVariant {
    return map[value] ?? fallback;
}

const commonProjectStatusVariants: Record<string, BadgeVariant> = {
    active: 'default',
    completed: 'success',
    abandoned: 'destructive',
};

const todoStatusVariants: Record<string, BadgeVariant> = {
    in_progress: 'default',
    completed: 'success',
    cancelled: 'destructive',
};

const opportunityStatusVariants: Record<string, BadgeVariant> = {
    won: 'success',
    persuing: 'default',
    considering: 'warning',
    rejected: 'destructive',
    expired: 'destructive',
};

const priorityVariants: Record<string, BadgeVariant> = {
    high: 'destructive',
    medium: 'warning',
};

const habitStatusVariants: Record<string, BadgeVariant> = {
    active: 'default',
    paused: 'warning',
    archived: 'secondary',
};

const journalMoodVariants: Record<string, BadgeVariant> = {
    great: 'success',
    good: 'success',
    neutral: 'secondary',
    low: 'warning',
    bad: 'destructive',
};

const transactionTypeVariants: Record<string, BadgeVariant> = {
    income: 'success',
    expense: 'destructive',
};

const questionDifficultyVariants: Record<string, BadgeVariant> = {
    easy: 'success',
    medium: 'warning',
    hard: 'destructive',
};

const inboxItemStatusVariants: Record<string, BadgeVariant> = {
    unread: 'warning',
    processed: 'success',
};

export const statusVariants = {
    project: commonProjectStatusVariants,
    goal: commonProjectStatusVariants,
    todo: todoStatusVariants,
    opportunity: opportunityStatusVariants,
    priority: priorityVariants,
    habit: habitStatusVariants,
    mood: journalMoodVariants,
    transaction: transactionTypeVariants,
    difficulty: questionDifficultyVariants,
    inbox: inboxItemStatusVariants,
};

export const statusOptions: FilterOption[] = [
    { value: '', label: 'All Statuses' },
    { value: 'draft', label: 'Draft' },
    { value: 'active', label: 'Active' },
    { value: 'completed', label: 'Completed' },
    { value: 'abandoned', label: 'Abandoned' },
];

export const todoStatusOptions: FilterOption[] = [
    { value: '', label: 'All Statuses' },
    { value: 'todo', label: 'To Do' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
];

export const opportunityStatusOptions: FilterOption[] = [
    { value: '', label: 'All Statuses' },
    { value: 'new', label: 'New' },
    { value: 'considering', label: 'Considering' },
    { value: 'persuing', label: 'Pursuing' },
    { value: 'won', label: 'Won' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'expired', label: 'Expired' },
];

export const priorityOptions: FilterOption[] = [
    { value: '', label: 'All Priorities' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
];

export const scopeOptions: FilterOption[] = [
    { value: 'independent', label: 'Independent only' },
    { value: 'all', label: 'All items' },
];

export const resourceTypeOptions: FilterOption[] = [
    { value: '', label: 'All Types' },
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

export const scheduleRecurrenceOptions: FilterOption[] = [
    { value: '', label: 'All Recurrences' },
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
];

export const eventWhenOptions: FilterOption[] = [
    { value: '', label: 'All Times' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'past', label: 'Past' },
];

export const journalMoodOptions: FilterOption[] = [
    { value: '', label: 'All Moods' },
    { value: 'great', label: 'Great' },
    { value: 'good', label: 'Good' },
    { value: 'neutral', label: 'Neutral' },
    { value: 'low', label: 'Low' },
    { value: 'bad', label: 'Bad' },
];

export const habitStatusOptions: FilterOption[] = [
    { value: '', label: 'All Statuses' },
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'archived', label: 'Archived' },
];

export const habitFrequencyOptions: FilterOption[] = [
    { value: '', label: 'All Frequencies' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
];

export const transactionTypeOptions: FilterOption[] = [
    { value: '', label: 'All Types' },
    { value: 'income', label: 'Income' },
    { value: 'expense', label: 'Expense' },
];

export const inboxStatusOptions: FilterOption[] = [
    { value: 'all', label: 'All Captures' },
    { value: 'unread', label: 'Unread' },
    { value: 'processed', label: 'Processed' },
];

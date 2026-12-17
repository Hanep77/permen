import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
};

export type AppVariant = 'header' | 'sidebar';

export type FlashToastAction = {
    label: string;
    url: string;
    method?: 'get' | 'post';
};

export type FlashToast = {
    id?: string;
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
    action?: FlashToastAction;
};

export type AuthLayoutProps = {
    children?: ReactNode;
    name?: string;
    title?: string;
    description?: string;
};

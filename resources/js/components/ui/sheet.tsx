"use client";

import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface SheetProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
}

export function Sheet({ open, onClose, title, description, children }: SheetProps) {
    const panelRef = useRef<HTMLElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    const requestClose = useCallback(() => {
        onCloseRef.current();
    }, []);

    useEffect(() => {
        if (!open) {
            return;
        }

        const previousActive =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const focusTimer = window.setTimeout(() => {
            const firstField = panelRef.current?.querySelector<HTMLElement>(
                'input:not([type="hidden"]), textarea, select, [contenteditable="true"]',
            );
            (firstField ?? panelRef.current)?.focus();
        }, 50);

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                requestClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            previousActive?.focus();
        };
    }, [open, requestClose]);

    if (!open) {
        return null;
    }

    const handlePanelKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Tab') {
            return;
        }

        const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );

        if (!focusable || focusable.length === 0) {
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    };

    const content = (
        <div
            className="fixed inset-0 z-[60]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sheet-title"
        >
            <div
                className="animate-sheet-fade fixed inset-0 bg-scrim/40"
                onClick={requestClose}
                aria-hidden="true"
            />
            <aside
                ref={panelRef}
                tabIndex={-1}
                onKeyDown={handlePanelKeyDown}
                className="animate-sheet-in fixed inset-y-0 right-0 flex w-full flex-col bg-surface shadow-elevation-3 outline-none sm:max-w-xl"
            >
                <header className="flex items-start justify-between gap-4 border-b border-outline-variant px-6 py-4">
                    <div>
                        <h2 id="sheet-title" className="text-headline-small text-on-surface">
                            {title}
                        </h2>
                        {description ? (
                            <p className="mt-1 text-body-medium text-on-surface-variant">
                                {description}
                            </p>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        onClick={requestClose}
                        className="rounded-full p-2 text-on-surface-variant transition hover:bg-on-surface/8"
                        aria-label="Close panel"
                    >
                        <X className="size-5" />
                    </button>
                </header>
                <div className="flex-1 overflow-y-auto">
                    <div className="flex min-h-full flex-col px-6 py-5 [&>form]:flex [&>form]:flex-1 [&>form]:flex-col">
                        {children}
                    </div>
                </div>
            </aside>
        </div>
    );

    return typeof document === 'undefined' ? content : createPortal(content, document.body);
}

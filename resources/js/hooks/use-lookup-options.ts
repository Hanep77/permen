'use client';

import { useEffect, useState } from 'react';
import { options as optionsRoute } from '@/routes';

export interface LookupOption {
    id: number;
    title: string;
}

export interface LookupOptions {
    projects: LookupOption[];
    goals: LookupOption[];
    learningItems: LookupOption[];
}

const emptyOptions: LookupOptions = {
    projects: [],
    goals: [],
    learningItems: [],
};

export function useLookupOptions(open: boolean) {
    const [options, setOptions] = useState<LookupOptions>(emptyOptions);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(false);

        fetch(optionsRoute().url, { headers: { Accept: 'application/json' } })
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load options');
                }

                return response.json() as Promise<LookupOptions>;
            })
            .then((data) => {
                if (!cancelled) {
                    setOptions(data);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError(true);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [open]);

    return { options, loading, error };
}

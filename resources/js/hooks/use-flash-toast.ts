import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

let lastToastSignature = '';
let lastToastAt = 0;

export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            const now = Date.now();
            const signature = JSON.stringify(data);

            if (signature === lastToastSignature && now - lastToastAt < 1000) {
                return;
            }

            lastToastSignature = signature;
            lastToastAt = now;

            const action = data.action;
            const toastId = data.id;

            const options = {
                ...(toastId ? { id: toastId } : {}),
                ...(action
                    ? {
                          action: {
                              label: action.label,
                              onClick: () => {
                                  if (toastId) {
                                      toast.dismiss(toastId);
                                  }

                                  if (action.method === 'get') {
                                      router.visit(action.url);
                                  } else {
                                      router.post(action.url);
                                  }
                              },
                          },
                      }
                    : {}),
            };

            toast[data.type](data.message, options);
        });
    }, []);
}

// import { usePage } from '@inertiajs/react';

import { User } from 'lucide-react';

// import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    // const { name } = usePage().props;

    return (
        <>
            <div className="bg-primary-container text-on-primary-container flex size-10 items-center justify-center rounded-md">
                {/* <AppLogoIcon className="size-5 fill-current" /> */}
                <User className="size-5" />
            </div>
            <div className="ml-1 grid flex-1 text-left">
                <span className="text-title-medium text-on-surface truncate leading-tight">
                    PERMEN
                </span>
            </div>
        </>
    );
}

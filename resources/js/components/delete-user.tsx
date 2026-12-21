import { Form } from '@inertiajs/react';
import { useRef, useState } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';

export default function DeleteUser() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const [isConfirming, setIsConfirming] = useState(false);

    return (
        <div className="space-y-6">
            <Heading
                variant="small"
                title="Delete account"
                description="Delete your account and all of its resources"
            />
            <div className="border-outline-variant bg-error-container/50 space-y-4 rounded-md border p-5">
                <div className="text-on-error-container relative space-y-0.5">
                    <p className="text-title-small">Warning</p>
                    <p className="text-body-medium">
                        Please proceed with caution, this cannot be undone.
                    </p>
                </div>

                {!isConfirming ? (
                    <button
                        type="button"
                        className="bg-error text-label-large text-on-error hover:elevation-1 rounded-full px-6 py-2.5 transition"
                        onClick={() => setIsConfirming(true)}
                        data-test="delete-user-button"
                    >
                        Delete account
                    </button>
                ) : (
                    <div className="border-error/30 space-y-4 border-t pt-4">
                        <h3 className="text-title-medium text-on-error-container">
                            Confirm account deletion
                        </h3>
                        <p className="text-body-medium text-on-surface-variant">
                            Enter your password. This action permanently removes
                            your account and its data.
                        </p>
                        <Form
                            {...ProfileController.destroy.form()}
                            options={{
                                preserveScroll: true,
                            }}
                            onError={() => passwordInput.current?.focus()}
                            resetOnSuccess
                            className="space-y-6"
                        >
                            {({ resetAndClearErrors, processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <label
                                            htmlFor="password"
                                            className="sr-only"
                                        >
                                            Password
                                        </label>

                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            ref={passwordInput}
                                            placeholder="Password"
                                            autoComplete="current-password"
                                        />

                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="text-label-large text-primary hover:bg-primary/8 rounded-full px-6 py-2.5 transition"
                                            onClick={() => {
                                                resetAndClearErrors();
                                                setIsConfirming(false);
                                            }}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="bg-error text-label-large text-on-error hover:elevation-1 rounded-full px-6 py-2.5 transition disabled:opacity-40"
                                            data-test="confirm-delete-user-button"
                                        >
                                            Delete account
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                )}
            </div>
        </div>
    );
}

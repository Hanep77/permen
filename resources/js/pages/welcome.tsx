import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, BookOpen, Rocket, Video } from 'lucide-react';
import { dashboard, login } from '@/routes';
import { register } from '@/routes';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function Welcome() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Welcome" />
            <div className="bg-surface text-on-surface flex min-h-screen flex-col">
                {/* M3 top app bar */}
                <header className="bg-surface-container flex h-16 items-center gap-2 px-4 lg:px-8">
                    <span className="bg-primary-container text-label-large text-on-primary-container flex size-10 items-center justify-center rounded-md">
                        P
                    </span>
                    <span className="text-title-large">Permen</span>
                    <div className="flex-1" />
                    <nav className="flex items-center gap-2">
                        {auth.user ? (
                            <Button as={Link} href={dashboard().url}>
                                Dashboard
                            </Button>
                        ) : (
                            <>
                                <Button
                                    as={Link}
                                    href={login().url}
                                    variant="text"
                                >
                                    Log in
                                </Button>
                                <Button as={Link} href={register().url}>
                                    Register
                                </Button>
                            </>
                        )}
                    </nav>
                </header>

                <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-6 p-6 lg:p-10">
                    {/* M3 hero */}
                    <section className="bg-primary-container text-on-primary-container rounded-lg p-8 sm:p-12">
                        <p className="text-label-large">PERSONAL MANAGEMENT</p>
                        <h1 className="text-display-small mt-2">
                            Let&apos;s get started
                        </h1>
                        <p className="text-body-large text-on-primary-container/90 mt-3 max-w-xl">
                            Laravel has an incredibly rich ecosystem. We suggest
                            starting with the following.
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <a
                                href="https://cloud.laravel.com"
                                target="_blank"
                                rel="noreferrer"
                                className="bg-primary text-label-large text-on-primary hover:elevation-1 inline-flex h-14 items-center gap-2 rounded-md px-8 transition"
                            >
                                <Rocket className="size-5" />
                                Deploy now
                            </a>
                            <a
                                href="https://laravel.com/docs"
                                target="_blank"
                                rel="noreferrer"
                                className="border-outline text-label-large text-primary hover:bg-primary/8 inline-flex h-14 items-center gap-2 rounded-full border px-6 transition"
                            >
                                <BookOpen className="size-5" />
                                Documentation
                            </a>
                        </div>
                    </section>

                    <section className="grid gap-4 md:grid-cols-2">
                        <Card variant="filled">
                            <CardContent className="p-6 pt-6">
                                <span className="bg-secondary-container text-on-secondary-container flex size-12 items-center justify-center rounded-full">
                                    <BookOpen className="size-6" />
                                </span>
                                <h2 className="text-title-large mt-4">
                                    Read the documentation
                                </h2>
                                <p className="text-body-medium text-on-surface-variant mt-1">
                                    Everything you need to build with Laravel.
                                </p>
                                <a
                                    href="https://laravel.com/docs"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-label-large text-primary mt-4 inline-flex items-center gap-2 hover:underline"
                                >
                                    Open docs <ArrowRight className="size-4" />
                                </a>
                            </CardContent>
                        </Card>
                        <Card variant="filled">
                            <CardContent className="p-6 pt-6">
                                <span className="bg-tertiary-container text-on-tertiary-container flex size-12 items-center justify-center rounded-full">
                                    <Video className="size-6" />
                                </span>
                                <h2 className="text-title-large mt-4">
                                    Watch video tutorials
                                </h2>
                                <p className="text-body-medium text-on-surface-variant mt-1">
                                    Learn step by step at Laracasts.
                                </p>
                                <a
                                    href="https://laracasts.com"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-label-large text-primary mt-4 inline-flex items-center gap-2 hover:underline"
                                >
                                    Visit Laracasts{' '}
                                    <ArrowRight className="size-4" />
                                </a>
                            </CardContent>
                        </Card>
                    </section>
                </main>
            </div>
        </>
    );
}

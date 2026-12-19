import { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    LayoutDashboard,
    Settings,
    LogOut,
    Menu,
    X,
    PanelLeft,
    Bell,
    Check,
    Search as SearchIcon,
    Mail,
    CircleCheck,
    SquareTerminal,
    Calendar,
    CalendarDays,
    Flag,
    Target,
    Repeat2,
    BookOpen,
    FileQuestion,
    Wallet,
    Users,
    NotepadText,
    Folder,
    NotepadTextDashed,
    Briefcase,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { dashboard, logout } from '@/routes';
import { edit as editProfile } from '@/routes/profile';
import calendar from '@/routes/calendar';
import inbox from '@/routes/inbox';
import goals from '@/routes/goals';
import projects from '@/routes/projects';
import opportunities from '@/routes/opportunities';
import todos from '@/routes/todos';
import notes from '@/routes/notes';
import resources from '@/routes/resources';
import learningItems from '@/routes/learning-items';
import schedules from '@/routes/schedules';
import events from '@/routes/events';
import habits from '@/routes/habits';
import journal from '@/routes/journal';
import questionBanks from '@/routes/question-banks';
import transactions from '@/routes/transactions';
import people from '@/routes/people';
import search from '@/routes/search';
import notificationsRoute from '@/routes/notifications';
import type { AppLayoutProps, Navigation } from '@/types';
import { extractHref } from '@/types/navigation';
import { formatTimeValue } from '@/lib/utils';

interface NotificationItem {
    id: string;
    title: string;
    message: string;
    lines: string[];
    read_at: string | null;
    created_at: string | null;
}

interface NotificationsPayload {
    unread_count: number;
    items: NotificationItem[];
}

function formatNotificationDate(value: string | null): string {
    if (!value) {
        return '';
    }

    const date = new Date(value);

    return `${date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    })}, ${formatTimeValue(date)}`;
}

function isItemActive(itemHref: string, currentUrl: string): boolean {
    if (itemHref === '#') {
        return false;
    }

    const normalize = (path: string) =>
        path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

    const itemPath = normalize(itemHref);
    const currentPath = normalize(currentUrl);

    return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

const navigation: Navigation = [
    {
        section_title: 'overview',
        items: [
            { title: 'Dashboard', href: dashboard(), icon: LayoutDashboard },
            { title: 'Calendar', href: calendar.index(), icon: CalendarDays },
            { title: 'Inbox', href: inbox.index(), icon: Mail },
        ],
    },
    {
        section_title: 'Execution',
        items: [
            { title: 'Todos', href: todos.index(), icon: CircleCheck },
            { title: 'Projects', href: projects.index(), icon: SquareTerminal },
            { title: 'Schedules', href: schedules.index(), icon: Calendar },
            { title: 'Events', href: events.index(), icon: Flag },
        ],
    },
    {
        section_title: 'Development',
        items: [
            { title: 'Goals', href: goals.index(), icon: Target },
            { title: 'Habits', href: habits.index(), icon: Repeat2 },
            {
                title: 'Learning Items',
                href: learningItems.index(),
                icon: BookOpen,
            },
            {
                title: 'Question Banks',
                href: questionBanks.index(),
                icon: FileQuestion,
            },
        ],
    },
    {
        section_title: 'Life',
        items: [
            { title: 'Finance', href: transactions.index(), icon: Wallet },
            { title: 'People', href: people.index(), icon: Users },
            {
                title: 'Opportunities',
                href: opportunities.index(),
                icon: Briefcase,
            },
        ],
    },
    {
        section_title: 'Knowledge',
        items: [
            { title: 'Notes', href: notes.index(), icon: NotepadText },
            { title: 'Resources', href: resources.index(), icon: Folder },
            {
                title: 'Journal',
                href: journal.index(),
                icon: NotepadTextDashed,
            },
        ],
    },
    {
        section_title: 'Others',
        items: [{ title: 'Settings', href: editProfile(), icon: Settings }],
    },
];

export default function AppSidebarDashboardLayout({
    children,
    breadcrumbs,
}: AppLayoutProps) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const shouldBlurAfterBack = useRef(false);
    const page = usePage<{
        auth: { user: { name: string } };
        desktop: boolean;
        notifications: NotificationsPayload | null;
        inbox: { unread_count: number } | null;
    }>();
    const notifications = page.props.notifications;
    const inboxState = page.props.inbox;
    const isFullBleed = page.component === 'notes/show';

    const handleSearch = (event: React.FormEvent) => {
        event.preventDefault();
        const query = searchQuery.trim();

        if (query === '') {
            return;
        }

        router.get(search.index().url, { q: query });
    };

    const markAllRead = () => {
        router.post(
            notificationsRoute.readAll().url,
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const goBack = () => {
        shouldBlurAfterBack.current = true;
        window.history.back();
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) {
                return;
            }

            const target = event.target as HTMLElement | null;
            if (
                target?.closest(
                    'input, textarea, select, [contenteditable="true"]',
                )
            ) {
                return;
            }

            goBack();
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        return router.on('navigate', () => {
            if (!shouldBlurAfterBack.current) {
                return;
            }

            shouldBlurAfterBack.current = false;
            requestAnimationFrame(() => {
                if (document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur();
                }
            });
        });
    }, []);

    return (
        <div className="bg-surface text-on-surface min-h-screen">
            {/* M3 modal + standard navigation drawer */}
            <aside
                className={`bg-surface-container-low fixed inset-y-0 left-0 z-50 flex flex-col rounded-r-lg transition-all duration-300 ease-in-out ${
                    isSidebarCollapsed ? 'w-20' : 'w-80'
                } ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
                aria-label="Sidebar"
            >
                <div className="flex h-16 items-center justify-between px-4">
                    <Link
                        href={dashboard()}
                        className="flex items-center gap-3 rounded-full p-1"
                        aria-label="Go to dashboard"
                    >
                        <AppLogo />
                    </Link>
                    <button
                        className="text-on-surface-variant hover:bg-on-surface/8 rounded-full p-2 transition lg:hidden"
                        onClick={() => setIsSidebarOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <X className="size-6" />
                    </button>
                </div>

                <nav
                    className="m3-drawer-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4"
                    aria-label="Main navigation"
                >
                    {navigation.map((section) => (
                        <div key={section.section_title} className="mb-2">
                            {!isSidebarCollapsed && (
                                <div className="text-title-small text-on-surface-variant px-4 pt-2 pb-1 capitalize">
                                    {section.section_title}
                                </div>
                            )}
                            {section.items.map((item) => {
                                const itemHref = extractHref(item.href);
                                const isActive = isItemActive(
                                    itemHref,
                                    page.url,
                                );
                                const isDisabled = item.href == '#';
                                const unreadInboxCount =
                                    item.title === 'Inbox'
                                        ? (inboxState?.unread_count ?? 0)
                                        : 0;
                                return (
                                    <Link
                                        key={item.title}
                                        href={item.href}
                                        className={`text-label-large relative flex h-14 items-center gap-3 rounded-full px-4 transition-colors ${
                                            isSidebarCollapsed
                                                ? 'justify-center'
                                                : 'justify-start'
                                        } ${
                                            isActive
                                                ? 'bg-secondary-container text-on-secondary-container'
                                                : isDisabled
                                                  ? 'text-on-surface/40 cursor-default'
                                                  : 'text-on-surface-variant hover:bg-on-surface/8'
                                        }`}
                                        title={
                                            isSidebarCollapsed
                                                ? item.title
                                                : undefined
                                        }
                                    >
                                        {item.icon && (
                                            <item.icon
                                                className="size-6 shrink-0"
                                                aria-hidden="true"
                                            />
                                        )}
                                        {!isSidebarCollapsed && (
                                            <>
                                                <span className="min-w-0 flex-1 truncate">
                                                    {item.title}
                                                </span>
                                                {unreadInboxCount > 0 ? (
                                                    <span className="bg-error text-on-error flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-medium">
                                                        {unreadInboxCount > 99
                                                            ? '99+'
                                                            : unreadInboxCount}
                                                    </span>
                                                ) : null}
                                            </>
                                        )}
                                        {isSidebarCollapsed &&
                                        unreadInboxCount > 0 ? (
                                            <span className="bg-error text-on-error absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full text-[9px] font-medium">
                                                {unreadInboxCount > 9
                                                    ? '9+'
                                                    : unreadInboxCount}
                                            </span>
                                        ) : null}
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {!page.props.desktop && (
                    <div className="p-3">
                        <Link
                            href={logout()}
                            method="post"
                            as="button"
                            className={`text-label-large text-on-surface-variant hover:bg-on-surface/8 flex h-14 w-full items-center gap-3 rounded-full px-4 transition-colors ${
                                isSidebarCollapsed
                                    ? 'justify-center'
                                    : 'justify-start'
                            }`}
                            title={isSidebarCollapsed ? 'Log out' : undefined}
                        >
                            <LogOut
                                className="size-6 shrink-0"
                                aria-hidden="true"
                            />
                            {!isSidebarCollapsed && <span>Log out</span>}
                        </Link>
                    </div>
                )}
            </aside>

            <div
                className={`transition-all duration-300 ease-in-out ${
                    isSidebarOpen || isSidebarCollapsed
                        ? 'lg:pl-20'
                        : 'lg:pl-80'
                }`}
            >
                {/* M3 small top app bar */}
                <header className="bg-surface-container text-on-surface sticky top-0 z-40 flex h-16 items-center gap-2 px-4 lg:px-6">
                    <button
                        className="text-on-surface-variant hover:bg-on-surface/8 rounded-full p-2 transition lg:hidden"
                        onClick={() => setIsSidebarOpen(true)}
                        aria-label="Open sidebar"
                    >
                        <Menu className="size-6" />
                    </button>

                    <button
                        className="text-on-surface-variant hover:bg-on-surface/8 hidden rounded-full p-2 transition lg:block"
                        onClick={() =>
                            setIsSidebarCollapsed(!isSidebarCollapsed)
                        }
                        aria-label="Toggle sidebar"
                    >
                        <PanelLeft className="size-5" />
                    </button>

                    <button
                        className="text-on-surface-variant hover:bg-on-surface/8 rounded-full p-2 transition"
                        onClick={goBack}
                        aria-label="Go back"
                    >
                        <ArrowLeft className="size-5" />
                    </button>

                    <form
                        onSubmit={handleSearch}
                        className="relative ml-2 hidden min-w-0 flex-1 md:block md:max-w-md"
                    >
                        <SearchIcon className="text-on-surface-variant pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <input
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            placeholder="Search everything..."
                            aria-label="Search everything"
                            className="bg-surface-container-highest text-body-medium text-on-surface placeholder:text-on-surface-variant/70 focus:ring-primary h-10 w-full rounded-full pr-4 pl-10 outline-none focus:ring-2"
                        />
                    </form>
                    <Link
                        href={search.index().url}
                        className="text-on-surface-variant hover:bg-on-surface/8 rounded-full p-2 transition md:hidden"
                        aria-label="Search"
                    >
                        <SearchIcon className="size-5" />
                    </Link>
                    <div className="flex-1" />
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                    setNotificationsOpen((open) => !open)
                                }
                                className="text-on-surface-variant hover:bg-on-surface/8 relative rounded-full p-2 transition"
                                aria-label="Notifications"
                                aria-expanded={notificationsOpen}
                            >
                                <Bell className="size-5" />
                                {notifications &&
                                notifications.unread_count > 0 ? (
                                    <span className="bg-error text-on-error absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full text-[10px] font-medium">
                                        {notifications.unread_count > 9
                                            ? '9+'
                                            : notifications.unread_count}
                                    </span>
                                ) : null}
                            </button>
                            {notificationsOpen ? (
                                <div className="border-outline-variant bg-surface-container-high shadow-elevation-2 absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-md border">
                                    <div className="border-outline-variant flex items-center justify-between border-b px-4 py-3">
                                        <span className="text-title-small text-on-surface">
                                            Notifications
                                        </span>
                                        <button
                                            type="button"
                                            onClick={markAllRead}
                                            disabled={
                                                !notifications ||
                                                notifications.unread_count === 0
                                            }
                                            className="text-label-medium text-primary hover:bg-primary/8 inline-flex items-center gap-1 rounded-full px-2 py-1 transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                                        >
                                            <Check className="size-3.5" />
                                            Mark all read
                                        </button>
                                    </div>
                                    <div className="max-h-96 overflow-y-auto">
                                        {!notifications ||
                                        notifications.items.length === 0 ? (
                                            <p className="text-body-medium text-on-surface-variant px-4 py-6 text-center">
                                                No notifications yet.
                                            </p>
                                        ) : (
                                            notifications.items.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className={`border-outline-variant space-y-1 border-b px-4 py-3 last:border-b-0 ${
                                                        item.read_at
                                                            ? 'opacity-70'
                                                            : ''
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="text-label-large text-on-surface">
                                                            {item.title}
                                                        </p>
                                                        {!item.read_at ? (
                                                            <span className="bg-primary size-2 shrink-0 rounded-full" />
                                                        ) : null}
                                                    </div>
                                                    <p className="text-body-small text-on-surface-variant">
                                                        {item.message}
                                                    </p>
                                                    {item.lines.length > 0 ? (
                                                        <ul className="text-body-small text-on-surface-variant list-disc space-y-0.5 pl-4">
                                                            {item.lines.map(
                                                                (
                                                                    line,
                                                                    index,
                                                                ) => (
                                                                    <li
                                                                        key={
                                                                            index
                                                                        }
                                                                    >
                                                                        {line}
                                                                    </li>
                                                                ),
                                                            )}
                                                        </ul>
                                                    ) : null}
                                                    <p className="text-label-small text-on-surface-variant/70">
                                                        {formatNotificationDate(
                                                            item.created_at,
                                                        )}
                                                    </p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            ) : null}
                        </div>
                        <span className="text-body-medium text-on-surface-variant hidden sm:inline">
                            {page.props.auth.user?.name}
                        </span>
                        <span className="bg-primary text-label-large text-on-primary flex size-10 items-center justify-center rounded-full">
                            {page.props.auth.user?.name
                                ?.charAt(0)
                                ?.toUpperCase() ?? '?'}
                        </span>
                    </div>
                </header>

                <main
                    className={
                        isFullBleed
                            ? 'bg-surface'
                            : 'bg-surface p-4 sm:p-6 lg:p-8'
                    }
                >
                    {!isFullBleed && breadcrumbs && breadcrumbs.length > 0 && (
                        <nav className="mb-6" aria-label="Breadcrumb">
                            <ol className="text-body-small text-on-surface-variant flex items-center gap-2">
                                {breadcrumbs.map((crumb, index) => (
                                    <li
                                        key={crumb.title}
                                        className="flex items-center gap-2"
                                    >
                                        {index > 0 && (
                                            <span
                                                className="text-outline"
                                                aria-hidden="true"
                                            >
                                                /
                                            </span>
                                        )}
                                        {index === breadcrumbs.length - 1 ? (
                                            <span className="text-on-surface font-medium">
                                                {crumb.title}
                                            </span>
                                        ) : (
                                            <Link
                                                href={crumb.href}
                                                className="hover:text-primary rounded-xs"
                                            >
                                                {crumb.title}
                                            </Link>
                                        )}
                                    </li>
                                ))}
                            </ol>
                        </nav>
                    )}
                    {children}
                </main>
            </div>

            {isSidebarOpen && (
                <div
                    className="bg-scrim/40 fixed inset-0 z-40 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}
        </div>
    );
}

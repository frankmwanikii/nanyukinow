import SiteLayout from '@/Layouts/SiteLayout';
import CloseButton from '@/Components/site/CloseButton';
import { MemberAvatar } from '@/Components/site/MemberAccountMenu';
import {
    BookmarkMark,
    CardMark,
    DashboardMark,
    GearMark,
    ListMark,
    MenuMark,
    MessageMark,
    SignOutMark,
    MailMark,
    UpgradePlansMark,
} from '@/Components/site/Mark';
import { FlashToast } from '@/Components/site/SuccessToast';
import ThemeToggle from '@/Components/ThemeToggle';
import { ThemeProvider, useTheme } from '@/hooks/useUiTheme';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { registerAccountMenuOpener } from '@/lib/accountMenuBridge';
import { celebrateConfetti } from '@/lib/celebrateConfetti';

const ACCOUNT_FLASH_KEY = 'nn:account-flash';
const ADD_PASSKEY_FLAG = 'nn_add_passkey';

/**
 * Persist a one-shot toast across a full page reload (e.g. upgrade polling).
 * @param {string} message
 * @param {'success' | 'error'} [tone]
 */
export function stashAccountFlash(message, tone = 'success') {
    if (typeof window === 'undefined' || !message) return;
    try {
        window.sessionStorage.setItem(
            ACCOUNT_FLASH_KEY,
            JSON.stringify({ message: String(message), tone }),
        );
    } catch {
        // Ignore quota / private-mode failures.
    }
}

function readStashedFlash() {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(ACCOUNT_FLASH_KEY);
        if (!raw) return null;
        window.sessionStorage.removeItem(ACCOUNT_FLASH_KEY);
        const parsed = JSON.parse(raw);
        if (!parsed?.message) return null;
        return {
            message: String(parsed.message),
            tone: parsed.tone === 'error' ? 'error' : 'success',
        };
    } catch {
        return null;
    }
}

function AccountFlashToast() {
    const { flash } = usePage().props;
    const [toast, setToast] = useState(null);
    const celebratedKey = useRef(null);

    useEffect(() => {
        const stashed = readStashedFlash();
        if (stashed) {
            setToast(stashed);
            return;
        }

        const message = flash?.success || flash?.error || flash?.status;
        if (!message) {
            setToast(null);
            return;
        }

        setToast({
            message: String(message),
            tone: flash?.error ? 'error' : 'success',
        });
    }, [flash?.success, flash?.error, flash?.status]);

    useEffect(() => {
        if (!toast || toast.tone !== 'success') {
            return;
        }
        if (!/submitted for review/i.test(toast.message)) {
            return;
        }
        const key = `${toast.tone}:${toast.message}`;
        if (celebratedKey.current === key) {
            return;
        }
        celebratedKey.current = key;
        celebrateConfetti();
    }, [toast]);

    if (!toast) return null;

    return (
        <FlashToast
            key={`${toast.tone}:${toast.message}`}
            message={toast.message}
            tone={toast.tone}
            onDismiss={() => setToast(null)}
        />
    );
}

/** Fallback until the real site nav is measured (logo h-14 + py-5 ≈ 96px) */
const NAV_H_FALLBACK = 96;

function navActive(patterns) {
    return patterns.some((pattern) => {
        try {
            return route().current(pattern);
        } catch {
            return false;
        }
    });
}

function useSiteNavHeight() {
    const [navH, setNavH] = useState(NAV_H_FALLBACK);

    useEffect(() => {
        const el = document.querySelector('[data-site-nav]');
        if (!el) return undefined;

        const update = () => {
            const h = Math.ceil(el.getBoundingClientRect().height);
            if (h > 0) setNavH(h);
        };

        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        window.addEventListener('resize', update);
        return () => {
            ro.disconnect();
            window.removeEventListener('resize', update);
        };
    }, []);

    return navH;
}

function NavLink({ item, onNavigate }) {
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            className={`group relative flex items-center gap-3 px-3 py-2.5 text-[15px] font-semibold transition ${
                item.active
                    ? 'bg-olive-900 text-white dark:bg-mustard dark:text-earth-dusk'
                    : 'text-olive-800 hover:bg-olive-100 hover:text-olive-950 dark:text-olive-200 dark:hover:bg-olive-900 dark:hover:text-white'
            }`}
        >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.badge > 0 ? (
                <span
                    className={`min-w-[1.35rem] px-1.5 py-0.5 text-center text-[11px] font-bold leading-none ${
                        item.active
                            ? 'bg-mustard text-earth-dusk dark:bg-olive-950 dark:text-mustard'
                            : 'bg-mustard text-earth-dusk'
                    }`}
                >
                    {item.badge > 9 ? '9+' : item.badge}
                </span>
            ) : null}
        </Link>
    );
}

function AccountShell({ title = 'Account', children }) {
    const { auth, messages, notifications } = usePage().props;
    const { isDark, setTheme } = useTheme();
    const user = auth?.user;
    const [mobileOpen, setMobileOpen] = useState(false);
    const navH = useSiteNavHeight();
    const navPx = `${navH}px`;

    const unreadMessages =
        (messages?.unread_count || 0) + (notifications?.unread_count || 0);

    const items = useMemo(
        () =>
            [
                {
                    label: 'Home',
                    href: route('account.index'),
                    icon: DashboardMark,
                    active: navActive(['account.index']),
                },
                {
                    label: 'Bookmarks',
                    href: route('account.bookmarks'),
                    icon: BookmarkMark,
                    active: navActive(['account.bookmarks']),
                },
                {
                    label: 'Listings',
                    href: route('account.listings.index'),
                    icon: ListMark,
                    active: navActive(['account.listings.*']),
                },
                {
                    label: 'Messages',
                    href: route('account.messages'),
                    icon: MessageMark,
                    active: navActive([
                        'account.messages',
                        'account.messages.show',
                    ]),
                    badge: unreadMessages,
                },
                {
                    label: 'Concerns',
                    href: route('account.tickets.index'),
                    icon: MailMark,
                    active: navActive(['account.tickets.*']),
                },
                {
                    label: 'Plans',
                    href: route('account.upgrade'),
                    icon: UpgradePlansMark,
                    active: navActive(['account.upgrade']),
                    hide: user?.plan === 'premium',
                },
                {
                    label: 'Billing',
                    href: route('account.billing'),
                    icon: CardMark,
                    active: navActive(['account.billing']),
                },
                {
                    label: 'Settings',
                    href: route('profile.edit'),
                    icon: GearMark,
                    active: navActive(['profile.edit']),
                },
            ].filter((item) => !item.hide),
        [user?.plan, unreadMessages],
    );

    useEffect(() => {
        return registerAccountMenuOpener(() => setMobileOpen(true));
    }, []);

    useEffect(() => {
        try {
            if (sessionStorage.getItem(ADD_PASSKEY_FLAG) !== '1') {
                return;
            }
            if (route().current('profile.edit')) {
                return;
            }
            router.visit(`${route('profile.edit')}#passkeys`);
        } catch {
            // ignore
        }
    }, []);

    useEffect(() => {
        if (!mobileOpen) return undefined;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prev;
            document.removeEventListener('keydown', onKey);
        };
    }, [mobileOpen]);

    const DesktopSidebar = () => (
        <div className="flex h-full flex-col overflow-y-auto">
            {user ? (
                <div className="flex shrink-0 items-center gap-3 border-b border-olive-900/15 px-4 py-5 dark:border-olive-800">
                    <MemberAvatar user={user} size="md" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-sans text-[15px] font-semibold leading-snug text-olive-950 dark:text-olive-50">
                            {user.name}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-olive-600 dark:text-olive-400">
                            {user.plan_label || 'Free'}
                        </p>
                    </div>
                </div>
            ) : null}

            <nav className="flex-1 space-y-0.5 px-2 py-3" aria-label="Account">
                {items.map((item) => (
                    <NavLink key={item.label} item={item} />
                ))}
            </nav>

            <div className="shrink-0 border-t border-olive-900/15 px-2 py-3 dark:border-olive-800">
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-[15px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                >
                    <SignOutMark className="h-5 w-5 shrink-0" />
                    Sign out
                </Link>
            </div>
        </div>
    );

    const mobileMenu =
        typeof document !== 'undefined' && mobileOpen
            ? createPortal(
                  <div className={isDark ? 'dark' : ''}>
                      <button
                          type="button"
                          aria-label="Close menu"
                          className="fixed inset-0 z-[2000] bg-olive-950/50 lg:hidden"
                          onClick={() => setMobileOpen(false)}
                      />
                      <aside
                          className="fixed inset-y-0 left-0 z-[2001] flex h-[100dvh] w-[min(19rem,88vw)] flex-col border-r border-olive-900/20 bg-white dark:border-olive-800 dark:bg-olive-950 dark:text-olive-50 lg:hidden"
                          role="dialog"
                          aria-modal="true"
                          aria-label="Account menu"
                      >
                          <div className="flex shrink-0 items-start gap-3 border-b border-olive-900/15 bg-earth-sand px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] dark:border-olive-800 dark:bg-olive-900">
                              {user ? (
                                  <>
                                      <MemberAvatar user={user} size="md" />
                                      <div className="min-w-0 flex-1 pt-0.5">
                                          <p className="truncate font-sans text-base font-semibold leading-snug text-olive-950 dark:text-olive-50">
                                              {user.name}
                                          </p>
                                          <p className="mt-0.5 truncate text-sm text-olive-600 dark:text-olive-400">
                                              {user.plan_label || 'Free'} plan
                                          </p>
                                      </div>
                                  </>
                              ) : (
                                  <p className="flex-1 pt-1 font-sans text-base font-semibold text-olive-950 dark:text-olive-50">
                                      Account
                                  </p>
                              )}
                              <CloseButton
                                  onClick={() => setMobileOpen(false)}
                                  size="md"
                                  label="Close menu"
                              />
                          </div>

                          <nav
                              className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 py-4"
                              aria-label="Account"
                          >
                              {items.map((item) => (
                                  <NavLink
                                      key={item.label}
                                      item={item}
                                      onNavigate={() => setMobileOpen(false)}
                                  />
                              ))}
                          </nav>

                          <div className="shrink-0 border-t border-olive-900/15 px-2 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-olive-800">
                              <Link
                                  href={route('logout')}
                                  method="post"
                                  as="button"
                                  onClick={() => setMobileOpen(false)}
                                  className="flex w-full items-center gap-3 px-3 py-2.5 text-[15px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                              >
                                  <SignOutMark className="h-5 w-5 shrink-0" />
                                  Sign out
                              </Link>
                          </div>
                      </aside>
                  </div>,
                  document.body,
              )
            : null;

    return (
        <div className={isDark ? 'dark' : ''}>
            <div
                style={{ paddingTop: navPx }}
                className="min-h-svh bg-earth-sand text-earth-dusk dark:bg-olive-950 dark:text-olive-50"
            >
                <aside
                    className="fixed bottom-0 left-0 z-30 hidden w-60 border-r border-olive-900/15 bg-white dark:border-olive-800 dark:bg-olive-950 lg:block xl:w-64"
                    style={{ top: navPx }}
                >
                    <DesktopSidebar />
                </aside>

                {mobileMenu}

                <div className="min-w-0 lg:pl-60 xl:pl-64">
                    <header
                        className="sticky z-20 flex items-center gap-3 border-b border-olive-900/15 bg-earth-sand px-4 py-3 dark:border-olive-800 dark:bg-olive-950 sm:px-6"
                        style={{ top: navPx }}
                    >
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="inline-flex h-10 w-10 items-center justify-center text-olive-800 transition hover:bg-olive-100 dark:text-olive-200 dark:hover:bg-olive-800 lg:hidden"
                            aria-label="Open account menu"
                            aria-expanded={mobileOpen}
                        >
                            <MenuMark className="h-5 w-5" />
                        </button>
                        <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold tracking-tight text-olive-950 dark:text-olive-50 sm:text-2xl">
                            {title}
                        </h1>
                        <ThemeToggle isDark={isDark} setTheme={setTheme} />
                    </header>

                    <div className="px-4 py-5 pb-8 sm:px-6 sm:py-6 lg:px-8 lg:pb-6">
                        {user?.needs_phone_verification ? (
                            <div className="mb-5 flex flex-col gap-3 border border-mustard/40 bg-mustard/15 px-4 py-3 text-sm text-earth-dusk dark:border-mustard/30 dark:bg-mustard/10 dark:text-mustard sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <p className="min-w-0 leading-relaxed">
                                    Add and verify your mobile number. You need
                                    it before you submit a listing for review.
                                </p>
                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    <Link
                                        href={route('phone.verification.notice')}
                                        className="inline-flex items-center justify-center rounded-sm border border-olive-900 bg-olive-900 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-earth-dusk"
                                    >
                                        Verify mobile
                                    </Link>
                                    <Link
                                        href={route('phone.verification.dismiss')}
                                        method="post"
                                        as="button"
                                        className="inline-flex items-center justify-center px-2 py-1.5 text-sm font-semibold underline-offset-2 hover:underline"
                                    >
                                        Not now
                                    </Link>
                                </div>
                            </div>
                        ) : null}
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function AccountLayout({ title = 'Account', children }) {
    return (
        <SiteLayout hideFooter hideNyukiWidget compactNav>
            <ThemeProvider>
                <AccountShell title={title}>{children}</AccountShell>
                <AccountFlashToast />
            </ThemeProvider>
        </SiteLayout>
    );
}

import AccountLayout from '@/Layouts/AccountLayout';
import Modal from '@/Components/Modal';
import CloseButton from '@/Components/site/CloseButton';
import {
    BookmarkMark,
    CloseMark,
    ForwardMark,
    ListMark,
    UpgradePlansMark,
} from '@/Components/site/Mark';
import { Head, Link, router } from '@inertiajs/react';
import { useId, useState } from 'react';
import {
    isAwaitingMpesaPrompt,
    memberFacingPaymentReference,
} from '@/utils/paymentReference';

function looksLikeHtml(value) {
    return /<\/?[a-z][\s\S]*>/i.test(String(value || ''));
}

function VerificationNotes({ notes, className = '' }) {
    if (!notes) {
        return null;
    }

    if (looksLikeHtml(notes)) {
        return (
            <div
                className={`nn-editor text-sm leading-relaxed text-olive-800 dark:text-olive-100 ${className}`}
                dangerouslySetInnerHTML={{ __html: notes }}
            />
        );
    }

    return (
        <p
            className={`text-sm leading-relaxed text-olive-800 dark:text-olive-100 ${className}`}
        >
            {notes}
        </p>
    );
}

function RejectedVerificationBanner({ items = [] }) {
    const [dismissed, setDismissed] = useState(false);
    const [reasonOpen, setReasonOpen] = useState(false);
    const titleId = useId();

    if (!items.length || dismissed) {
        return null;
    }

    const first = items[0];
    const title = first.title || 'your listing';
    const requestUrl = route(
        'account.listings.verification.create',
        first.slug || first.id,
    );
    const hasReason = Boolean(first.verification_notes);

    return (
        <>
            <section className="relative flex flex-col gap-3 border border-rose-200 bg-rose-50 px-4 py-3 pr-12 text-sm text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-100 sm:flex-row sm:items-start sm:justify-between sm:px-5 sm:pr-14">
                <CloseButton
                    size="sm"
                    label="Dismiss verification notice"
                    onClick={() => setDismissed(true)}
                    className="absolute right-2 top-2 border-rose-300/70 text-rose-800 hover:border-rose-400 hover:bg-white/70 dark:border-rose-800 dark:text-rose-100 dark:hover:bg-rose-950/60"
                />
                <div className="min-w-0 leading-relaxed">
                    <p className="font-semibold">Verification not approved</p>
                    <p className="mt-0.5 text-rose-800 dark:text-rose-200">
                        {items.length === 1
                            ? `We could not verify “${title}” with the documents you sent.`
                            : `${items.length} listings need new documents. Start with “${title}”.`}
                    </p>
                    {hasReason ? (
                        <button
                            type="button"
                            onClick={() => setReasonOpen(true)}
                            className="mt-2 inline-flex min-h-9 items-center border border-rose-300 bg-white px-2.5 text-xs font-semibold text-olive-900 transition hover:border-olive-900 hover:bg-olive-50 dark:border-rose-800 dark:bg-olive-950 dark:text-olive-50 dark:hover:border-olive-400 dark:hover:bg-olive-900"
                        >
                            See why
                        </button>
                    ) : null}
                </div>
                <Link
                    href={requestUrl}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-olive-900 bg-olive-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-earth-dusk"
                >
                    Upload new documents
                    <ForwardMark className="h-4 w-4" />
                </Link>
            </section>

            <Modal
                show={reasonOpen}
                onClose={() => setReasonOpen(false)}
                maxWidth="md"
            >
                <div className="flex items-start justify-between gap-3 border-b border-olive-200 px-5 py-4 dark:border-olive-800">
                    <h2
                        id={titleId}
                        className="font-display text-lg font-semibold text-olive-950 dark:text-white"
                    >
                        Why it was declined
                    </h2>
                    <CloseButton
                        size="sm"
                        onClick={() => setReasonOpen(false)}
                    />
                </div>
                <div className="px-5 py-4" aria-labelledby={titleId}>
                    <VerificationNotes notes={first.verification_notes} />
                </div>
                <div className="flex justify-end border-t border-olive-200 px-5 py-4 dark:border-olive-800">
                    <button
                        type="button"
                        onClick={() => setReasonOpen(false)}
                        className="inline-flex min-h-11 items-center border border-olive-300 bg-white px-3 text-sm font-semibold text-olive-900 hover:bg-olive-50 dark:border-olive-600 dark:bg-olive-950 dark:text-olive-50 dark:hover:bg-olive-900"
                    >
                        Close
                    </button>
                </div>
            </Modal>
        </>
    );
}

function PendingPaymentSummary({ upgrade }) {
    const ref = memberFacingPaymentReference(upgrade.payment_reference);

    return (
        <>
            Pending payment for <strong>{upgrade.to_label}</strong>
            {ref ? ` (ref ${ref})` : ''}
        </>
    );
}

function MetricCard({ label, children, href }) {
    const inner = (
        <>
            <p className="text-sm font-medium text-olive-600 dark:text-olive-400">
                {label}
            </p>
            <div className="mt-2">{children}</div>
        </>
    );

    const shell =
        'border border-olive-900/15 bg-white p-4 transition dark:border-olive-800 dark:bg-olive-900 sm:p-5';

    if (href) {
        return (
            <Link
                href={href}
                className={`${shell} hover:border-olive-900/35 dark:hover:border-olive-600`}
            >
                {inner}
            </Link>
        );
    }

    return <div className={shell}>{inner}</div>;
}

export default function Index({
    plan,
    bookmarksCount = 0,
    pendingUpgrade = null,
    rejectedVerifications = [],
}) {
    const [trialBannerHidden, setTrialBannerHidden] = useState(false);
    const [trialBusy, setTrialBusy] = useState(false);
    const trialBannerVisible =
        Boolean(plan?.show_trial_banner) && !trialBannerHidden;

    const usedPct = plan.listing_limit
        ? Math.min(100, (plan.listings_used / plan.listing_limit) * 100)
        : 0;

    const claimTrial = () => {
        if (trialBusy) {
            return;
        }
        setTrialBusy(true);
        setTrialBannerHidden(true);
        router.post(
            route('account.premium-trial.claim'),
            {},
            {
                preserveScroll: true,
                onFinish: () => setTrialBusy(false),
                onError: () => setTrialBannerHidden(false),
            },
        );
    };

    const dismissTrialBanner = () => {
        if (trialBusy) {
            return;
        }
        setTrialBannerHidden(true);
        setTrialBusy(true);
        router.post(
            route('account.premium-trial.dismiss'),
            {},
            {
                preserveScroll: true,
                onFinish: () => setTrialBusy(false),
                onError: () => setTrialBannerHidden(false),
            },
        );
    };

    return (
        <AccountLayout title="Dashboard">
            <Head title="Dashboard" />

            <div className="space-y-5">
                <RejectedVerificationBanner items={rejectedVerifications} />

                {trialBannerVisible ? (
                    <section className="relative overflow-hidden border border-mustard/40 bg-gradient-to-br from-mustard/90 via-mustard to-[#e0a41f] px-4 py-4 text-earth-dusk shadow-sm sm:px-5">
                        <button
                            type="button"
                            onClick={dismissTrialBanner}
                            disabled={trialBusy}
                            className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full text-earth-dusk/70 transition hover:bg-earth-dusk/10 hover:text-earth-dusk disabled:opacity-60"
                            aria-label="Dismiss trial offer"
                        >
                            <CloseMark className="h-4 w-4" />
                        </button>
                        <div className="flex flex-col gap-3 pr-8 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                            <div className="min-w-0">
                                <p className="font-display text-lg font-semibold tracking-tight sm:text-xl">
                                    Get 3 months of Premium free
                                </p>
                                <p className="mt-1 max-w-xl text-sm leading-relaxed text-earth-dusk/80">
                                    You are on Free now. Start a Premium trial
                                    to list more places and unlock the full
                                    toolkit. No payment for three months.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={claimTrial}
                                disabled={trialBusy}
                                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm bg-olive-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-olive-800 disabled:opacity-60"
                            >
                                <UpgradePlansMark className="h-4 w-4" />
                                {trialBusy ? 'Starting…' : 'Start free trial'}
                            </button>
                        </div>
                    </section>
                ) : null}

                <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                    <MetricCard label="Plan">
                        <p className="font-display text-2xl font-semibold text-olive-950 dark:text-olive-50">
                            {plan.label}
                        </p>
                    </MetricCard>
                    <MetricCard label="Listings" href={route('account.listings.index')}>
                        <p className="inline-flex items-center gap-2 font-display text-2xl font-semibold tabular-nums text-olive-950 dark:text-olive-50">
                            <ListMark className="h-5 w-5 text-olive-700 dark:text-olive-300" />
                            {plan.listings_used}
                            <span className="text-base font-normal text-olive-500 dark:text-olive-500">
                                {plan.unlimited_listings
                                    ? ' · Unlimited'
                                    : `/${plan.listing_limit}`}
                            </span>
                        </p>
                    </MetricCard>
                    <MetricCard label="Bookmarks" href={route('account.bookmarks')}>
                        <p className="inline-flex items-center gap-2 font-display text-2xl font-semibold tabular-nums text-olive-950 dark:text-olive-50">
                            <BookmarkMark
                                className="h-5 w-5 text-olive-700 dark:text-olive-300"
                                filled
                            />
                            {bookmarksCount}
                        </p>
                    </MetricCard>
                </section>

                <section className="border border-olive-900/15 bg-white dark:border-olive-800 dark:bg-olive-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-olive-900/10 px-4 py-4 sm:px-5 dark:border-olive-800">
                        <div>
                            <h2 className="font-display text-base font-semibold text-olive-950 dark:text-olive-50">
                                Plan usage
                            </h2>
                            <p className="mt-0.5 text-sm text-olive-600 dark:text-olive-400">
                                {plan.is_expired
                                    ? `Plan expired. You’re on Free until you renew${plan.label ? ` ${plan.label}` : ''}. Listings stay saved and go live again after renewal.`
                                    : plan.is_trial && plan.scheduled_plan_label
                                      ? `${plan.days_remaining != null ? `${plan.days_remaining} day${plan.days_remaining === 1 ? '' : 's'} left on your Premium trial. ` : ''}${plan.scheduled_plan_label} starts ${plan.scheduled_plan_at ? new Date(plan.scheduled_plan_at).toLocaleDateString() : 'after the trial'}.`
                                      : plan.is_trial && plan.days_remaining != null
                                      ? `${plan.days_remaining} day${plan.days_remaining === 1 ? '' : 's'} left on your Premium trial. Upgrade anytime to keep Premium after it ends.`
                                      : plan.is_trial && plan.expires_at
                                        ? `Premium trial ends ${new Date(plan.expires_at).toLocaleDateString()}`
                                      : plan.status === 'expiring_soon' && plan.days_remaining != null
                                      ? `${plan.days_remaining} day${plan.days_remaining === 1 ? '' : 's'} left. Renew to keep listings visible.`
                                      : plan.expires_at
                                        ? `${plan.days_remaining != null ? `${plan.days_remaining} days left · ` : ''}Renews ${new Date(plan.expires_at).toLocaleDateString()}`
                                        : 'Free plan limits apply'}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {plan.can_renew && !pendingUpgrade ? (
                                <Link
                                    href={route('account.upgrade', {
                                        plan: plan.renew_plan,
                                        billing: plan.renew_billing_period || 'month',
                                        renew: 1,
                                    })}
                                    className="inline-flex items-center gap-1.5 rounded-sm border border-mustard bg-mustard px-4 py-2 text-sm font-semibold text-earth-dusk transition hover:bg-olive-900 hover:text-white dark:hover:bg-olive-100 dark:hover:text-earth-dusk"
                                >
                                    <UpgradePlansMark className="h-4 w-4" />
                                    Renew plan
                                </Link>
                            ) : null}
                            {(plan.key !== 'premium' || plan.is_trial) &&
                            !plan.is_expired &&
                            !pendingUpgrade ? (
                                <Link
                                    href={route('account.upgrade')}
                                    className={`inline-flex items-center gap-1.5 rounded-sm px-4 py-2 text-sm font-semibold transition ${
                                        plan.can_renew && !plan.is_trial
                                            ? 'border border-olive-900/20 bg-white text-olive-900 hover:border-olive-900/40 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-100'
                                            : 'border border-mustard bg-mustard text-earth-dusk hover:bg-olive-900 hover:text-white dark:hover:bg-olive-100 dark:hover:text-earth-dusk'
                                    }`}
                                >
                                    <UpgradePlansMark className="h-4 w-4" />
                                    {plan.is_trial
                                        ? 'Keep Premium'
                                        : plan.can_renew
                                          ? 'Change plan'
                                          : 'Upgrade plan'}
                                </Link>
                            ) : null}
                        </div>
                    </div>
                    <div className="px-4 py-4 sm:px-5">
                        <div className="h-1.5 overflow-hidden bg-olive-100 dark:bg-olive-800">
                            <div
                                className="h-full bg-olive-900 transition-all dark:bg-mustard"
                                style={{ width: `${usedPct}%` }}
                            />
                        </div>
                        {pendingUpgrade && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-olive-900/10 bg-earth-sand px-3 py-2.5 text-sm text-olive-800 dark:border-olive-800 dark:bg-olive-950 dark:text-olive-200">
                                <span>
                                    {isAwaitingMpesaPrompt(pendingUpgrade) ? (
                                        <>
                                            <strong>M-Pesa prompt sent</strong> for{' '}
                                            <strong>{pendingUpgrade.to_label}</strong>.
                                            Check your phone and enter your PIN.
                                        </>
                                    ) : (
                                        <PendingPaymentSummary upgrade={pendingUpgrade} />
                                    )}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.post(
                                            route('account.upgrade.cancel', pendingUpgrade.id),
                                        )
                                    }
                                    className="font-semibold text-rose-700 hover:underline dark:text-rose-400"
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </AccountLayout>
    );
}

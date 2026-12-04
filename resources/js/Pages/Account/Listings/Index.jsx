import AccountLayout from '@/Layouts/AccountLayout';
import {
    ActionMenu,
    DataTable,
    ExpiryCell,
    StatusBadge,
    Td,
    Th,
} from '@/Components/Admin/ui';
import { useConfirm } from '@/Components/ConfirmDialog';
import Pagination, {
    useClientPagination,
} from '@/Components/site/Pagination';
import Modal from '@/Components/Modal';
import CloseButton from '@/Components/site/CloseButton';
import {
    EmptyListingsMark,
    ForwardMark,
    ListMark,
    PlusMark,
    UpgradePlansMark,
    VerifiedMark,
} from '@/Components/site/Mark';
import { Head, Link, router } from '@inertiajs/react';
import { useId, useState } from 'react';

const PAGE_SIZE = 10;

function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function formatGraceDate(iso) {
    if (!iso) return null;
    return new Date(iso).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function listingKey(listing) {
    return listing.slug || listing.id;
}

function verificationCreateUrl(listing) {
    return route('account.listings.verification.create', listingKey(listing));
}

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
                className={`nn-editor mt-2 text-sm leading-relaxed ${className}`}
                dangerouslySetInnerHTML={{ __html: notes }}
            />
        );
    }

    return (
        <p className={`mt-2 text-sm leading-relaxed ${className}`}>{notes}</p>
    );
}

function RejectedVerificationBanner({ rejected }) {
    const [dismissed, setDismissed] = useState(false);
    const [reasonOpen, setReasonOpen] = useState(false);
    const titleId = useId();

    if (!rejected.length || dismissed) {
        return null;
    }

    const first = rejected[0];
    const title = first.title || 'your listing';
    const hasReason = Boolean(first.verification_notes);

    return (
        <>
            <div className="relative flex flex-col gap-3 border border-rose-200 bg-rose-50 px-4 py-3 pr-12 text-sm text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-100 sm:flex-row sm:items-start sm:justify-between sm:px-5 sm:pr-14">
                <CloseButton
                    size="sm"
                    label="Dismiss verification notice"
                    onClick={() => setDismissed(true)}
                    className="absolute right-2 top-2 border-rose-300/70 text-rose-800 hover:border-rose-400 hover:bg-white/70 dark:border-rose-800 dark:text-rose-100 dark:hover:bg-rose-950/60"
                />
                <div className="min-w-0 leading-relaxed">
                    <p className="font-semibold">Verification not approved</p>
                    <p className="mt-0.5 text-rose-800 dark:text-rose-200">
                        {rejected.length === 1
                            ? `We could not verify “${title}” with the documents you sent.`
                            : `${rejected.length} listings need new documents. Start with “${title}”.`}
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
                    href={verificationCreateUrl(first)}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-olive-900 bg-olive-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-earth-dusk"
                >
                    Upload new documents
                    <ForwardMark className="h-4 w-4" />
                </Link>
            </div>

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
                    <VerificationNotes
                        notes={first.verification_notes}
                        className="mt-0 text-olive-800 dark:text-olive-100"
                    />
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

function VerificationPrompt({ rejected, requestable, pending }) {
    if (rejected.length > 0) {
        return <RejectedVerificationBanner rejected={rejected} />;
    }

    if (requestable.length > 0) {
        const first = requestable[0];
        const title = first.title || 'your listing';

        return (
            <div className="flex flex-col gap-3 border border-mustard/40 bg-mustard/15 px-4 py-3 text-sm text-earth-dusk dark:border-mustard/30 dark:bg-mustard/10 dark:text-mustard sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="min-w-0 leading-relaxed">
                    <p className="font-semibold text-earth-dusk dark:text-mustard">
                        Get the blue tick
                    </p>
                    <p className="mt-0.5">
                        {requestable.length === 1
                            ? `Upload ownership or permit documents so we can verify “${title}”.`
                            : `${requestable.length} published listings can request verification. Start with “${title}”, or use Request verification on any listing row.`}
                    </p>
                </div>
                <Link
                    href={verificationCreateUrl(first)}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-olive-900 bg-olive-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-earth-dusk"
                >
                    Request verification
                    <ForwardMark className="h-4 w-4" />
                </Link>
            </div>
        );
    }

    if (pending.length > 0) {
        const first = pending[0];
        const title = first.title || 'Your listing';

        return (
            <div className="border border-olive-900/15 bg-olive-50 px-4 py-3 text-sm text-olive-800 dark:border-olive-700 dark:bg-olive-950/60 dark:text-olive-200 sm:px-5">
                <p className="font-semibold text-olive-950 dark:text-olive-50">
                    Verification pending
                </p>
                <p className="mt-0.5 leading-relaxed">
                    {pending.length === 1
                        ? `We’re reviewing documents for “${title}”. You’ll get an email when it’s done.`
                        : `We’re reviewing documents for ${pending.length} listings. You’ll get an email when each review is done.`}
                </p>
            </div>
        );
    }

    return null;
}

function ListingVerificationStatus({ listing }) {
    if (listing.is_verified) {
        return null;
    }

    if (listing.verification_status === 'pending') {
        return (
            <p className="mt-0.5 truncate text-xs text-amber-700 dark:text-amber-300">
                Verification pending
            </p>
        );
    }

    if (listing.can_request_verification) {
        const rejected = listing.verification_status === 'rejected';

        return (
            <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-olive-600 dark:text-olive-400">
                <span className={rejected ? 'text-rose-700 dark:text-rose-300' : undefined}>
                    {rejected ? 'Verification declined' : 'Not verified'}
                </span>
                <Link
                    href={verificationCreateUrl(listing)}
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-olive-900 underline-offset-2 hover:underline dark:text-olive-100"
                >
                    {rejected ? 'Request again' : 'Request verification'}
                </Link>
            </p>
        );
    }

    return null;
}

export default function Index({ plan, listings = [] }) {
    const { confirm, dialog } = useConfirm();
    const { page, totalPages, setPage, pageItems } = useClientPagination(
        listings,
        PAGE_SIZE,
    );

    const graceListings = listings.filter((listing) => listing.claim_grace_active);
    const graceEndsAt = graceListings
        .map((listing) => listing.claim_grace_ends_at)
        .filter(Boolean)
        .sort()[0];
    const graceDateLabel = formatGraceDate(graceEndsAt);

    const rejectedVerificationListings = listings.filter(
        (listing) =>
            listing.can_request_verification &&
            listing.verification_status === 'rejected',
    );
    const requestableListings = listings.filter(
        (listing) =>
            listing.can_request_verification &&
            listing.verification_status !== 'rejected',
    );
    const pendingVerificationListings = listings.filter(
        (listing) =>
            !listing.is_verified && listing.verification_status === 'pending',
    );

    const remove = async (listing) => {
        const ok = await confirm({
            title: 'Delete listing?',
            message: `Delete “${listing.title || 'Untitled'}”? This cannot be undone.`,
            confirmLabel: 'Delete',
        });
        if (!ok) return;
        router.delete(route('account.listings.destroy', listingKey(listing)));
    };

    return (
        <AccountLayout title="Listings">
            {dialog}
            <Head title="Listings" />

            <div className="space-y-5">
                {graceListings.length > 0 && graceDateLabel ? (
                    <div className="border border-mustard/40 bg-mustard/15 px-4 py-3 text-sm text-earth-dusk dark:border-mustard/30 dark:bg-mustard/10 dark:text-mustard sm:px-5">
                        <p>
                            {graceListings.length === 1
                                ? `“${graceListings[0].title || 'Your listing'}” keeps its current plan until ${graceDateLabel}. After that it moves to Free. Verified status stays.`
                                : `Claimed listings keep their current plan until ${graceDateLabel}. After that they move to Free. Verified status stays.`}
                        </p>
                        {plan.key !== 'premium' ? (
                            <Link
                                href={route('account.upgrade')}
                                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-2 hover:underline"
                            >
                                Upgrade to keep paid placement
                            </Link>
                        ) : null}
                    </div>
                ) : null}

                <VerificationPrompt
                    rejected={rejectedVerificationListings}
                    requestable={requestableListings}
                    pending={pendingVerificationListings}
                />

                <section className="border border-olive-900/15 bg-white dark:border-olive-800 dark:bg-olive-900">
                    <div className="flex items-center justify-between gap-3 border-b border-olive-900/10 px-4 py-4 sm:px-5 dark:border-olive-800">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <ListMark className="h-5 w-5 shrink-0 text-olive-800 dark:text-olive-200" />
                            <div className="min-w-0">
                                <h2 className="font-display text-base font-semibold text-olive-950 dark:text-olive-50">
                                    Your listings
                                </h2>
                                <p className="mt-0.5 text-sm text-olive-600 dark:text-olive-400">
                                    {plan.unlimited_listings
                                        ? `${plan.listings_used} used · Unlimited`
                                        : `${plan.listings_used}/${plan.listing_limit} used`}
                                </p>
                            </div>
                        </div>
                        {plan.can_create ? (
                            <Link
                                href={route('account.listings.create')}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-olive-100 px-3.5 py-2 text-sm font-semibold text-olive-950 transition hover:bg-olive-200 dark:bg-olive-800 dark:text-olive-50 dark:hover:bg-olive-700"
                            >
                                <PlusMark className="h-4 w-4" />
                                Add listing
                            </Link>
                        ) : plan.key !== 'premium' ? (
                            <Link
                                href={route('account.upgrade')}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-mustard bg-mustard px-3.5 py-2 text-sm font-semibold text-earth-dusk transition hover:bg-olive-900 hover:text-white"
                            >
                                <UpgradePlansMark className="h-4 w-4" />
                                Upgrade plan
                            </Link>
                        ) : null}
                    </div>

                    {listings.length === 0 ? (
                        <div className="bg-olive-800 px-4 py-14 text-center sm:px-5 sm:py-16">
                            <EmptyListingsMark className="mx-auto h-12 w-12 text-white/85 sm:h-14 sm:w-14" />
                            <p className="mt-3 font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                                Nothing here yet!
                            </p>
                            <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-white/75 sm:text-base">
                                {plan.unlimited_listings
                                    ? 'Add your first listing and submit it for review to go live.'
                                    : `Your plan includes ${plan.listing_limit} listing${plan.listing_limit === 1 ? '' : 's'}. Add one and submit it for review to go live.`}
                            </p>
                            {plan.can_create ? (
                                <Link
                                    href={route('account.listings.create')}
                                    className="mt-6 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-mustard px-7 py-3 text-[15px] font-semibold text-olive-950 transition hover:bg-white"
                                >
                                    <PlusMark className="h-4 w-4" />
                                    Add listing
                                </Link>
                            ) : plan.key !== 'premium' ? (
                                <Link
                                    href={route('account.upgrade')}
                                    className="mt-6 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-mustard px-7 py-3 text-[15px] font-semibold text-olive-950 transition hover:bg-white"
                                >
                                    <UpgradePlansMark className="h-4 w-4" />
                                    Upgrade plan
                                </Link>
                            ) : null}
                        </div>
                    ) : (
                        <>
                            <DataTable>
                                <thead>
                                    <tr>
                                        <Th>Title</Th>
                                        <Th>Category</Th>
                                        <Th>Last modified</Th>
                                        <Th>Expiry date</Th>
                                        <Th>Date published</Th>
                                        <Th>Status</Th>
                                        <Th align="right">Actions</Th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageItems.map((listing) => {
                                        const editUrl = route(
                                            'account.listings.edit',
                                            listing.slug || listing.id,
                                        );
                                        const openEdit = () => {
                                            router.visit(editUrl);
                                        };

                                        return (
                                            <tr
                                                key={listing.id}
                                                role="link"
                                                tabIndex={0}
                                                onClick={openEdit}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        openEdit();
                                                    }
                                                }}
                                                className="cursor-pointer transition hover:bg-olive-50/80 dark:hover:bg-olive-800/40"
                                            >
                                                <Td>
                                                    <div className="flex min-w-[12rem] items-center gap-3">
                                                        <div className="h-10 w-10 shrink-0 overflow-hidden bg-olive-100 dark:bg-olive-800">
                                                            {listing.image_url ? (
                                                                <img
                                                                    src={listing.image_url}
                                                                    alt=""
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full items-center justify-center text-[9px] font-semibold text-olive-400 dark:text-olive-500">
                                                                    N/A
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="inline-flex max-w-full items-center gap-1.5 text-sm font-semibold text-olive-950 dark:text-olive-50">
                                                                {listing.is_verified ? (
                                                                    <span
                                                                        className="inline-flex shrink-0"
                                                                        aria-label="Verified listing"
                                                                    >
                                                                        <VerifiedMark className="h-4 w-4 text-[#0095F6]" />
                                                                    </span>
                                                                ) : null}
                                                                <span className="truncate">
                                                                    {listing.title || 'Untitled'}
                                                                </span>
                                                            </p>
                                                            <ListingVerificationStatus
                                                                listing={listing}
                                                            />
                                                            {listing.claim_grace_active &&
                                                            listing.claim_grace_ends_at ? (
                                                                <p className="mt-0.5 truncate text-xs text-earth-dusk dark:text-mustard">
                                                                    Plan grace until{' '}
                                                                    {formatGraceDate(
                                                                        listing.claim_grace_ends_at,
                                                                    )}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                </Td>
                                                <Td>
                                                    <span className="text-sm text-olive-700 dark:text-olive-200">
                                                        {listing.category || '—'}
                                                    </span>
                                                </Td>
                                                <Td>
                                                    <span className="whitespace-nowrap text-sm text-olive-600 dark:text-olive-300">
                                                        {formatDate(listing.updated_at)}
                                                    </span>
                                                </Td>
                                                <Td>
                                                    <ExpiryCell
                                                        expiresAt={listing.expires_at}
                                                        isExpired={listing.is_expired}
                                                    />
                                                </Td>
                                                <Td>
                                                    <span className="whitespace-nowrap text-sm text-olive-600 dark:text-olive-300">
                                                        {formatDate(listing.published_at)}
                                                    </span>
                                                </Td>
                                                <Td>
                                                    <StatusBadge status={listing.status} />
                                                </Td>
                                                <Td
                                                    align="right"
                                                    onClick={(e) => e.stopPropagation()}
                                                    onKeyDown={(e) => e.stopPropagation()}
                                                >
                                                    <ActionMenu
                                                        label="Actions"
                                                        items={[
                                                            ...(listing.is_published &&
                                                            listing.status === 'published'
                                                                ? [
                                                                      {
                                                                          label: 'View',
                                                                          href: route(
                                                                              'listings.show',
                                                                              listing.slug,
                                                                          ),
                                                                      },
                                                                  ]
                                                                : []),
                                                            {
                                                                label: 'Edit',
                                                                href: editUrl,
                                                            },
                                                            ...(listing.can_request_verification
                                                                ? [
                                                                      {
                                                                          label:
                                                                              listing.verification_status ===
                                                                              'rejected'
                                                                                  ? 'Upload new documents'
                                                                                  : 'Request verification',
                                                                          href: verificationCreateUrl(
                                                                              listing,
                                                                          ),
                                                                      },
                                                                  ]
                                                                : []),
                                                            {
                                                                label: 'Delete',
                                                                danger: true,
                                                                onClick: () => remove(listing),
                                                            },
                                                        ]}
                                                    />
                                                </Td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </DataTable>
                            <Pagination
                                className="border-t border-olive-900/10 px-4 py-5 dark:border-olive-800"
                                page={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                label="Listings pagination"
                            />
                        </>
                    )}
                </section>
            </div>
        </AccountLayout>
    );
}

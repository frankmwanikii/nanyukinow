import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    BookmarkMark,
    EatMark,
    EventMark,
    ExploreMark,
    HeartMark,
    PinMark,
    PropertyMark,
    ServicesMark,
    ShopMark,
    StarMark,
    StayMark,
    VerifiedMark,
} from '@/Components/site/Mark';
import ListingTierBadge from '@/Components/site/ListingTierBadge';
import { explorePath } from '@/data/categories';
import { listingHref } from '@/data/listings';
import { eventCardDateLabel } from '@/Components/listing/eventDates';
import { toggleListingBookmark } from '@/utils/listingBookmark';
import {
    listingSubcategories,
    subcategoryCardLabel,
} from '@/utils/listingSubcategories';

const CATEGORY_MARKS = {
    eatDrink: EatMark,
    stay: StayMark,
    shopping: ShopMark,
    thingsToDo: ExploreMark,
    events: EventMark,
    properties: PropertyMark,
    services: ServicesMark,
};

function csrfToken() {
    const raw = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='))
        ?.split('=')
        .slice(1)
        .join('=');
    return raw ? decodeURIComponent(raw) : null;
}

export default function ListingCard({
    listing,
    featured = false,
    className = '',
    allowClick = true,
    inert = false,
    footerTone = 'white',
}) {
    const { auth, likedListingIds = [] } = usePage().props;
    const bookmarkedIds = auth?.user?.bookmarkedListingIds ?? [];
    const bookmarkKey = Array.isArray(bookmarkedIds)
        ? bookmarkedIds.map(Number).sort((a, b) => a - b).join(',')
        : '';
    const likedKey = Array.isArray(likedListingIds)
        ? likedListingIds.map(Number).sort((a, b) => a - b).join(',')
        : '';
    const [liked, setLiked] = useState(() =>
        (Array.isArray(likedListingIds) ? likedListingIds : []).includes(
            Number(listing.id),
        ),
    );
    const [bookmarked, setBookmarked] = useState(() =>
        bookmarkedIds.includes(Number(listing.id)),
    );
    const [bookmarkBusy, setBookmarkBusy] = useState(false);
    const [likeCount, setLikeCount] = useState(
        () => Number(listing.likesCount ?? listing.likes_count ?? 0) || 0,
    );
    const [likeBusy, setLikeBusy] = useState(false);
    const href = listingHref(listing);
    const isEvent = listing.categoryKey === 'events';
    // Prefer dedicated card cover (4:3). Fall back to full poster for older events.
    const cover = isEvent
        ? listing.image || listing.eventPoster
        : listing.image;
    const dateLabel = isEvent
        ? eventCardDateLabel(listing.startDate)
        : null;
    const categoryLabel =
        listing.categoryKey === 'properties' && listing.propertyType
            ? listing.propertyType
            : subcategoryCardLabel(listing) || listing.category || 'Listing';
    const regionLabel = listing.location || listing.city || null;
    const ratingValue = Number(listing.rating ?? 0);
    const reviewsCount = Number(
        listing.reviewsCount ?? listing.reviewSummary?.count ?? 0,
    );
    const showRating = ratingValue > 0 || reviewsCount > 0;
    const ratingLabel =
        ratingValue > 0 ? ratingValue.toFixed(1) : null;
    // Properties keep a mustard cover ribbon. Other categories use the meta row.
    const priceLabel =
        listing.categoryKey === 'properties'
            ? listing.details?.price || listing.price || null
            : null;
    const priceMeta =
        listing.categoryKey === 'properties' || isEvent
            ? null
            : listing.priceLevel || listing.price_range || null;
    const distanceKm =
        listing.distanceKm != null && Number.isFinite(Number(listing.distanceKm))
            ? Number(listing.distanceKm)
            : null;
    const distanceLabel =
        distanceKm == null
            ? null
            : distanceKm < 1
              ? `${Math.round(distanceKm * 1000)} m away`
              : `${distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km away`;
    const openLabel =
        listing.isOpen === true
            ? 'Open'
            : listing.isOpen === false
              ? 'Closed'
              : null;
    const eventMeta = isEvent
        ? [listing.venue || regionLabel, listing.ticketPrice]
              .filter(Boolean)
              .join(' · ')
        : null;
    const categoryHref = listing.categoryKey
        ? explorePath(
              listing.categoryKey === 'properties' && listing.propertyType
                  ? {
                        category: listing.categoryKey,
                        propertyType: listing.propertyType,
                    }
                  : {
                        category: listing.categoryKey,
                        subcategory:
                            listingSubcategories(listing)[0] || undefined,
                    },
          )
        : null;
    const oliveFooter = footerTone === 'olive';
    const tier = listing.tier || 'free';
    const showTierBadge = tier === 'premium' || tier === 'featured';

    useEffect(() => {
        const ids = bookmarkKey
            ? bookmarkKey.split(',').map(Number)
            : [];
        setBookmarked(ids.includes(Number(listing.id)));
    }, [bookmarkKey, listing.id]);

    useEffect(() => {
        const ids = likedKey ? likedKey.split(',').map(Number) : [];
        setLiked(ids.includes(Number(listing.id)));
    }, [likedKey, listing.id]);

    const toggleBookmark = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (bookmarkBusy || inert || !listing.slug) return;

        if (!auth?.user) {
            router.visit(route('login'));
            return;
        }

        const next = !bookmarked;
        setBookmarked(next);
        setBookmarkBusy(true);
        try {
            const data = await toggleListingBookmark(listing.slug, next);
            if (typeof data.bookmarked === 'boolean') {
                setBookmarked(data.bookmarked);
            }
        } catch (err) {
            setBookmarked(!next);
            if (err?.status === 401) {
                router.visit(route('login'));
            }
        } finally {
            setBookmarkBusy(false);
        }
    };

    const toggleLike = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (likeBusy || inert || !listing.slug) return;

        const nextLiked = !liked;
        setLiked(nextLiked);
        setLikeCount((n) => Math.max(0, n + (nextLiked ? 1 : -1)));
        setLikeBusy(true);

        try {
            const token = csrfToken();
            const response = await fetch(route('listings.like', listing.slug), {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    ...(token ? { 'X-XSRF-TOKEN': token } : {}),
                },
                credentials: 'same-origin',
                body: JSON.stringify({ liked: nextLiked }),
            });
            if (!response.ok) throw new Error('Like failed');
            const data = await response.json();
            if (typeof data.likesCount === 'number') {
                setLikeCount(data.likesCount);
            }
            if (typeof data.liked === 'boolean') {
                setLiked(data.liked);
            }
        } catch {
            setLiked(!nextLiked);
            setLikeCount((n) => Math.max(0, n + (nextLiked ? -1 : 1)));
        } finally {
            setLikeBusy(false);
        }
    };

    const stop = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <article
            className={`group flex h-full min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border border-olive-900/15 bg-white ${
                featured ? 'border-olive-900/25' : ''
            } ${className}`}
            aria-hidden={inert ? true : undefined}
        >
            <Link
                href={href}
                prefetch
                className="flex min-h-0 min-w-0 flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-mustard"
                tabIndex={inert ? -1 : undefined}
                draggable={false}
                onClick={(e) => {
                    if (!allowClick) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                }}
            >
                <div className="relative isolate aspect-[4/3] shrink-0 overflow-hidden bg-olive-200">
                    {cover ? (
                        <img
                            src={cover}
                            alt={`${listing.title} cover`}
                            className="absolute inset-0 h-full w-full object-cover motion-safe:transition motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:scale-[1.04]"
                            loading="lazy"
                            decoding="async"
                            width={640}
                            height={480}
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-olive-100 text-sm font-medium text-olive-600">
                            No photo
                        </div>
                    )}

                    {cover ? (
                        <>
                            <div
                                className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-earth-dusk/40 via-earth-dusk/10 to-transparent"
                                aria-hidden="true"
                            />
                            <div
                                className="pointer-events-none absolute inset-0 z-[1] bg-grain opacity-25 mix-blend-overlay"
                                aria-hidden="true"
                            />
                        </>
                    ) : null}

                    {(showTierBadge || dateLabel || priceLabel || openLabel) && (
                        <div className="absolute left-0 top-0 z-10 flex max-w-[85%] flex-wrap gap-px">
                            {showTierBadge ? (
                                <ListingTierBadge tier={tier} />
                            ) : null}
                            {dateLabel ? (
                                <span className="bg-white px-2.5 py-1 text-xs font-semibold text-earth-dusk">
                                    {dateLabel}
                                </span>
                            ) : null}
                            {priceLabel ? (
                                <span className="bg-mustard px-2.5 py-1 text-xs font-semibold text-earth-dusk">
                                    {priceLabel}
                                </span>
                            ) : null}
                            {openLabel ? (
                                <span
                                    className={`px-2.5 py-1 text-xs font-semibold ${
                                        listing.isOpen
                                            ? 'bg-mint text-olive-950'
                                            : 'bg-earth-dusk/80 text-white'
                                    }`}
                                >
                                    {openLabel}
                                </span>
                            ) : null}
                        </div>
                    )}
                </div>

                <div
                    className={`relative z-10 flex min-w-0 flex-1 flex-col gap-2.5 px-3 py-3 sm:gap-3 sm:px-4 sm:py-4 ${
                        oliveFooter ? 'bg-olive-700 text-white' : 'bg-white text-earth-dusk'
                    }`}
                >
                    <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
                        {listing.logo ? (
                            <img
                                src={listing.logo}
                                alt=""
                                className={`mt-0.5 h-9 w-9 shrink-0 rounded-full object-cover sm:h-10 sm:w-10 ${
                                    oliveFooter
                                        ? 'ring-2 ring-white/80'
                                        : 'ring-2 ring-olive-200'
                                }`}
                                loading="lazy"
                                decoding="async"
                                width={40}
                                height={40}
                            />
                        ) : null}
                        <div className="min-w-0 flex-1">
                            <h3 className="font-display text-base font-semibold leading-snug tracking-tight sm:text-lg">
                                <span className="inline-flex max-w-full items-start gap-1.5">
                                    {listing.is_verified ? (
                                        <span
                                            className="mt-0.5 inline-flex shrink-0"
                                            aria-label="Verified listing"
                                        >
                                            <VerifiedMark className="h-4 w-4 text-mustard sm:h-[1.125rem] sm:w-[1.125rem]" />
                                        </span>
                                    ) : null}
                                    <span className="line-clamp-2 min-w-0">
                                        {listing.title}
                                    </span>
                                </span>
                            </h3>
                            {regionLabel || showRating || distanceLabel ? (
                                <p
                                    className={`mt-1 flex min-w-0 items-center gap-2 text-[15px] ${
                                        oliveFooter
                                            ? 'text-white/75'
                                            : 'text-olive-700'
                                    }`}
                                >
                                    {regionLabel ? (
                                        <span className="flex min-w-0 flex-1 items-center gap-1 truncate">
                                            <PinMark className="h-4 w-4 shrink-0" />
                                            <span className="truncate">
                                                {regionLabel}
                                            </span>
                                        </span>
                                    ) : (
                                        <span className="min-w-0 flex-1" />
                                    )}
                                    {distanceLabel ? (
                                        <span
                                            className={`shrink-0 tabular-nums ${
                                                oliveFooter
                                                    ? 'text-mustard'
                                                    : 'text-olive-800'
                                            }`}
                                        >
                                            {distanceLabel}
                                        </span>
                                    ) : null}
                                    {showRating ? (
                                        <span
                                            className={`inline-flex shrink-0 items-center gap-1 tabular-nums ${
                                                oliveFooter
                                                    ? 'text-white'
                                                    : 'text-earth-dusk'
                                            }`}
                                            aria-label={
                                                ratingLabel
                                                    ? `${ratingLabel} out of 5${
                                                          reviewsCount > 0
                                                              ? `, ${reviewsCount} reviews`
                                                              : ''
                                                      }`
                                                    : `${reviewsCount} reviews`
                                            }
                                        >
                                            <StarMark className="h-3.5 w-3.5 text-mustard" />
                                            {ratingLabel ? (
                                                <span className="font-semibold">
                                                    {ratingLabel}
                                                </span>
                                            ) : null}
                                            {reviewsCount > 0 ? (
                                                <span
                                                    className={
                                                        oliveFooter
                                                            ? 'text-white/70'
                                                            : 'text-olive-600'
                                                    }
                                                >
                                                    ({reviewsCount})
                                                </span>
                                            ) : null}
                                        </span>
                                    ) : null}
                                </p>
                            ) : null}
                            {eventMeta || priceMeta ? (
                                <p
                                    className={`mt-1 line-clamp-1 text-[13px] sm:text-sm ${
                                        oliveFooter
                                            ? 'text-white/70'
                                            : 'text-olive-600'
                                    }`}
                                >
                                    {eventMeta || priceMeta}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <div
                        className={`mt-auto flex min-w-0 items-center justify-between gap-2 border-t pt-2.5 sm:pt-3 ${
                            oliveFooter
                                ? 'border-white/15'
                                : 'border-olive-900/10'
                        }`}
                    >
                        {(() => {
                            const CategoryIcon =
                                CATEGORY_MARKS[listing.categoryKey] || null;
                            const categoryClass = `inline-flex min-h-11 min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-left text-[15px] font-medium ${
                                oliveFooter ? 'text-white/90' : 'text-olive-800'
                            }`;

                            if (categoryHref) {
                                return (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            stop(e);
                                            router.visit(categoryHref);
                                        }}
                                        className={`${categoryClass} underline-offset-2 hover:underline`}
                                    >
                                        {CategoryIcon ? (
                                            <CategoryIcon className="h-4 w-4 shrink-0" />
                                        ) : null}
                                        <span className="min-w-0 truncate">
                                            {categoryLabel}
                                        </span>
                                    </button>
                                );
                            }

                            return (
                                <p className={categoryClass}>
                                    {CategoryIcon ? (
                                        <CategoryIcon className="h-4 w-4 shrink-0" />
                                    ) : null}
                                    <span className="min-w-0 truncate">
                                        {categoryLabel}
                                    </span>
                                </p>
                            );
                        })()}

                        <div
                            className={`flex shrink-0 items-center ${
                                oliveFooter ? 'text-white' : 'text-earth-dusk'
                            }`}
                        >
                            <button
                                type="button"
                                disabled={bookmarkBusy || inert || !listing.slug}
                                onClick={toggleBookmark}
                                className="inline-flex h-11 w-11 items-center justify-center transition hover:opacity-70 disabled:opacity-60"
                                title="Bookmark"
                                aria-label={
                                    bookmarked
                                        ? 'Remove bookmark'
                                        : 'Bookmark listing'
                                }
                            >
                                <BookmarkMark
                                    className={`h-5 w-5 ${bookmarked ? 'text-mustard' : ''}`}
                                    filled={bookmarked}
                                />
                            </button>
                            <button
                                type="button"
                                disabled={likeBusy || inert || !listing.slug}
                                onClick={toggleLike}
                                className="inline-flex h-11 items-center gap-1.5 px-1.5 text-[15px] tabular-nums transition hover:opacity-70 disabled:opacity-60"
                                title="Likes"
                                aria-label={
                                    liked
                                        ? `Unlike listing, ${likeCount} likes`
                                        : `Like listing, ${likeCount} likes`
                                }
                            >
                                <HeartMark
                                    className={`h-5 w-5 ${liked ? 'text-mustard' : ''}`}
                                    filled={liked}
                                />
                                {likeCount}
                            </button>
                        </div>
                    </div>
                </div>
            </Link>
        </article>
    );
}

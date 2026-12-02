import { Link } from '@inertiajs/react';
import { ForwardMark, PinMark, VerifiedMark } from '@/Components/site/Mark';
import { listingHref } from '@/data/listings';
import { eventCardDateLabel } from '@/Components/listing/eventDates';
import { subcategoryCardLabel } from '@/utils/listingSubcategories';

/**
 * Compact listing card for Nyuki chat (cover + title + place).
 */
export default function NyukiListingCard({ listing }) {
    const href = listing.href || listingHref(listing);
    const isEvent = listing.categoryKey === 'events';
    const cover = isEvent
        ? listing.eventPoster || listing.image
        : listing.image;
    const dateLabel = isEvent ? eventCardDateLabel(listing.startDate) : null;
    const place = listing.location || listing.city || null;
    const categoryLabel =
        listing.categoryKey === 'properties' && listing.propertyType
            ? listing.propertyType
            : subcategoryCardLabel(listing) || listing.category || null;

    const details = [dateLabel, categoryLabel].filter(Boolean).join(' · ');

    return (
        <Link
            href={href}
            prefetch
            className="group flex h-full min-w-0 items-stretch rounded-2xl border border-olive-200/80 bg-white p-1.5 transition hover:border-olive-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
        >
            <div className="relative min-h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-olive-50">
                {cover ? (
                    <img
                        src={cover}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
                        loading="lazy"
                        decoding="async"
                        width={64}
                        height={64}
                    />
                ) : (
                    <div className="absolute inset-0 grid place-items-center text-olive-500">
                        <PinMark className="h-5 w-5" />
                    </div>
                )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2.5 py-1">
                <p className="text-sm font-bold leading-snug text-olive-950">
                    <span className="inline-flex max-w-full items-start gap-1">
                        {listing.is_verified ? (
                            <VerifiedMark className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0095F6]" />
                        ) : null}
                        <span className="min-w-0 [overflow-wrap:anywhere]">{listing.title}</span>
                    </span>
                </p>
                {place ? (
                    <p className="flex min-w-0 items-center gap-1 text-xs text-olive-700">
                        <PinMark className="h-3 w-3 shrink-0" />
                        <span className="truncate">{place}</span>
                    </p>
                ) : null}
                {details && <p className="text-xs text-olive-600 [overflow-wrap:anywhere]">{details}</p>}
            </div>
            <ForwardMark className="mr-1 h-4 w-4 shrink-0 self-center text-olive-500 group-hover:text-olive-900" />
        </Link>
    );
}

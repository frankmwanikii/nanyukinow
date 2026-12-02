import { Link } from '@inertiajs/react';
import { useCallback, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ReportListingModal, { OUTDATED_REPORT_REASON } from '@/Components/listing/ReportListingModal';
import NyukiPhotoGallery from '@/Components/site/NyukiPhotoGallery';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { ForwardMark, PinMark, VerifiedMark } from '@/Components/site/Mark';
import { listingHref } from '@/data/listings';
import { eventCardDateLabel } from '@/Components/listing/eventDates';
import { subcategoryCardLabel } from '@/utils/listingSubcategories';

/**
 * Compact listing card for Nyuki chat (cover + title + place).
 */
export default function NyukiListingCard({ listing, showPhotos = false }) {
    const galleryId = useId();
    const photos = Array.isArray(listing.photos) ? listing.photos : [];
    const [galleryOpen, setGalleryOpen] = useState(showPhotos);
    const hasGallery = galleryOpen && photos.length > 0;
    const [reportOpen, setReportOpen] = useState(false);
    const reportButton = useRef(null);
    const closeReport = useCallback(() => {
        setReportOpen(false);
        reportButton.current?.focus({ preventScroll: true });
    }, []);

    const href = listing.href || listingHref(listing);
    const isEvent = listing.categoryKey === 'events';
    // Prefer dedicated card cover (4:3). Fall back to full poster for older events.
    const cover = isEvent
        ? listing.image || listing.eventPoster
        : listing.image;
    const fitsPoster = isEvent && cover && (!listing.eventPoster || cover === listing.eventPoster);
    const dateLabel = isEvent && !listing.schedule ? eventCardDateLabel(listing.startDate) : null;
    const place = listing.location || listing.city || null;
    const categoryLabel =
        listing.categoryKey === 'properties' && listing.propertyType
            ? listing.propertyType
            : subcategoryCardLabel(listing) || listing.category || null;

    const details = [dateLabel, categoryLabel].filter(Boolean).join(' · ');
    const source = [listing.source, listing.listingUpdatedAt && `Updated ${listing.listingUpdatedAt}`]
        .filter(Boolean)
        .join(' · ');

    return (
        <div className="flex h-full min-w-0 flex-col rounded-2xl border border-olive-200/80 bg-white">
            <Link
                href={href}
                prefetch
                onClick={() => trackAnalyticsEvent('Nyuki Listing Opened')}
                className="group flex min-w-0 flex-1 items-stretch rounded-xl p-1.5 transition hover:bg-olive-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
            >
                {!hasGallery && <div className={`relative min-h-16 w-16 shrink-0 overflow-hidden rounded-xl ${fitsPoster ? 'bg-earth-dusk' : 'bg-olive-50'}`}>
                    {cover ? (
                        <img
                            src={cover}
                            alt=""
                            className={`absolute inset-0 h-full w-full ${fitsPoster ? 'object-contain' : 'object-cover motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]'}`}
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
                </div>}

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
            {hasGallery && (
                <NyukiPhotoGallery id={galleryId} photos={photos} title={listing.title} />
            )}
            {photos.length > 0 && !showPhotos && (
                <button
                    type="button"
                    aria-expanded={hasGallery}
                    aria-controls={hasGallery ? galleryId : undefined}
                    aria-label={`${hasGallery ? 'Hide photos' : 'View photos'} of ${listing.title}`}
                    onClick={() => setGalleryOpen(!hasGallery)}
                    className="mx-3 inline-flex min-h-9 w-fit items-center rounded-lg bg-olive-50 px-2.5 text-xs font-semibold text-olive-800 transition hover:bg-olive-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
                >
                    {hasGallery ? 'Hide photos' : photos.length === 1 ? 'View photo' : `View photos (${photos.length})`}
                </button>
            )}
            {listing.schedule && (
                <p className="px-3 pt-1 text-xs font-semibold leading-relaxed text-olive-800">
                    {listing.schedule}
                </p>
            )}
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 border-t border-olive-100 px-3">
                {source && <p className="pt-1 text-xs leading-relaxed text-olive-600">{source}</p>}
                <button
                    ref={reportButton}
                    type="button"
                    onClick={() => {
                        setReportOpen(true);
                        trackAnalyticsEvent('Nyuki Listing Report Opened');
                    }}
                    aria-label={`Report outdated info for ${listing.title}`}
                    className="min-h-8 rounded text-xs font-semibold text-olive-800 underline decoration-olive-300 underline-offset-2 hover:decoration-olive-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
                >
                    Report outdated info
                </button>
            </div>

            {reportOpen && createPortal(
                <div data-nyuki-report className="fixed inset-0 z-[1300]">
                    <ReportListingModal
                        open={reportOpen}
                        onClose={closeReport}
                        listing={listing}
                        initialReason={OUTDATED_REPORT_REASON}
                    />
                </div>,
                document.body,
            )}
        </div>
    );
}

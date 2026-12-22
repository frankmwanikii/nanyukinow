import { useMemo, useState } from 'react';
import { ExternalLink, MessageCircle, Phone, Ticket } from '@/Components/site/LucideCompat';
import { motion, useReducedMotion } from 'framer-motion';
import { VerifiedMark } from '@/Components/site/Mark';
import GalleryLightbox from '@/Components/listing/GalleryLightbox';
import { listingSubcategories } from '@/utils/listingSubcategories';
import { listingGalleryItems } from '@/utils/listingGalleryItems';
import { plainText } from '@/utils/plainText';

const primaryBtn =
    'nn-press inline-flex items-center justify-center gap-1.5 rounded-full bg-mustard px-3.5 py-2.5 text-xs font-bold text-olive-950 shadow-lift hover:bg-white sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm';
const secondaryBtn =
    'nn-press inline-flex items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3.5 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md hover:border-white/50 hover:bg-white hover:text-olive-950 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm';

function actionUrl(listing) {
    return (
        listing.bookingUrl ||
        listing.enquiryUrl ||
        listing.onlineStoreUrl ||
        listing.whatsappCatalogUrl ||
        listing.ticketUrl ||
        null
    );
}

export default function ListingHero({
    listing,
    secondaryCta,
    onMessage = null,
}) {
    const reduceMotion = useReducedMotion();
    const [lightboxIndex, setLightboxIndex] = useState(null);
    const galleryItems = useMemo(
        () => listingGalleryItems(listing),
        [listing],
    );
    const photoCount = galleryItems.length;

    const tel = listing.phone
        ? `tel:${String(listing.phone).replace(/\s+/g, '')}`
        : null;
    const isEvent = listing.categoryKey === 'events';
    // Same full-bleed cover treatment as places. Prefer the event poster.
    const heroImage = isEvent
        ? listing.eventPoster || listing.image
        : listing.image;
    const ticketUrl = listing.ticketUrl;
    const bookUrl = actionUrl(listing);
    // Shopping uses "Call store" as the phone CTA. Do not also show the
    // external book/store URL as a mustard "Call store" button.
    const showBookCta = Boolean(
        bookUrl && !ticketUrl && secondaryCta !== 'Call store',
    );
    const showCallPrimary = Boolean(tel && !ticketUrl && !showBookCta);
    const showCallSecondary = Boolean(tel && (ticketUrl || showBookCta));
    const contactHref = `#contact`;
    const openMessage = () => {
        if (onMessage) {
            onMessage();
            return;
        }
        if (typeof window !== 'undefined') {
            window.location.hash = 'contact';
        }
    };

    const subtitle = plainText(listing.tagline) || null;

    return (
        <header
            id="listing-hero"
            className="relative flex min-h-[52svh] items-end overflow-hidden bg-olive-900 pt-24 sm:min-h-[72svh] sm:pt-28 lg:min-h-[82svh]"
        >
            <div className="pointer-events-none absolute inset-0">
                {heroImage ? (
                    <motion.img
                        initial={reduceMotion ? false : { scale: 1.06 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                        src={heroImage}
                        alt=""
                        className="h-full w-full object-cover"
                    />
                ) : null}
                <div className="absolute inset-0 z-[2] bg-gradient-to-t from-earth-dusk via-earth-dusk/55 to-earth-dusk/20" />
                <div className="absolute inset-0 z-[2] bg-grain opacity-40 mix-blend-overlay" />
            </div>

            {photoCount > 0 ? (
                <button
                    type="button"
                    onClick={() => setLightboxIndex(0)}
                    className="absolute right-4 top-[max(5.5rem,env(safe-area-inset-top))] z-20 inline-flex min-h-10 items-center rounded-full border border-white/25 bg-earth-dusk/45 px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md transition hover:border-white/50 hover:bg-white hover:text-olive-950 sm:right-6 sm:top-[max(6.5rem,env(safe-area-inset-top))] sm:text-sm lg:right-8"
                >
                    {photoCount === 1 ? '1 photo' : `${photoCount} photos`}
                </button>
            ) : null}

            <div className="relative z-10 mx-auto w-full max-w-site px-4 pb-7 sm:px-6 sm:pb-10">
                <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
                    {/* Identity: logo, title, tagline */}
                    <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
                        {listing.logo ? (
                            <img
                                src={listing.logo}
                                alt=""
                                className="h-[4.25rem] w-[4.25rem] shrink-0 rounded-full border-[3px] border-white object-cover shadow-lift sm:h-20 sm:w-20 lg:h-24 lg:w-24"
                            />
                        ) : null}
                        <div className="min-w-0 flex-1">
                            {listing.categoryKey === 'properties' &&
                            (listing.propertyType ||
                                listingSubcategories(listing).length) ? (
                                <p className="mb-1.5 flex flex-wrap items-center gap-1.5 sm:mb-2 sm:gap-2">
                                    {listing.propertyType ? (
                                        <span className="inline-flex rounded-full bg-mustard px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-olive-950 sm:px-3 sm:py-1 sm:text-xs">
                                            {listing.propertyType}
                                        </span>
                                    ) : null}
                                    {listingSubcategories(listing).map((sub) => (
                                        <span
                                            key={sub}
                                            className="inline-flex rounded-full border border-white/25 bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md sm:px-3 sm:py-1 sm:text-xs"
                                        >
                                            {sub}
                                        </span>
                                    ))}
                                </p>
                            ) : null}
                            <h1 className="font-display text-[1.65rem] font-semibold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl">
                                <span className="inline-flex items-center gap-2">
                                    {listing.is_verified ? (
                                        <span
                                            className="inline-flex shrink-0"
                                            aria-label="Verified listing"
                                        >
                                            <VerifiedMark className="h-5 w-5 text-mustard sm:h-7 sm:w-7" />
                                        </span>
                                    ) : null}
                                    <span>{listing.title}</span>
                                </span>
                            </h1>
                            {subtitle ? (
                                <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-white/80 sm:mt-2 sm:text-base sm:leading-normal">
                                    {subtitle}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    {/* CTAs — equal-width on mobile, compact cluster on larger screens */}
                    <div className="flex w-full gap-2 sm:w-auto sm:flex-wrap sm:items-center sm:justify-end sm:gap-2.5 lg:shrink-0">
                        {ticketUrl ? (
                            <a
                                href={ticketUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`min-w-0 flex-1 sm:flex-none ${primaryBtn}`}
                            >
                                <Ticket className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                                <span className="truncate">Buy tickets</span>
                            </a>
                        ) : null}
                        {showBookCta ? (
                            <a
                                href={bookUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`min-w-0 flex-1 sm:flex-none ${primaryBtn}`}
                            >
                                {/wa\.me\//i.test(String(bookUrl)) ? (
                                    <MessageCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                                ) : (
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                                )}
                                <span className="truncate">
                                    {secondaryCta || 'Book now'}
                                </span>
                            </a>
                        ) : null}
                        {showCallPrimary ? (
                            <a
                                href={tel}
                                className={`min-w-0 flex-1 sm:flex-none ${primaryBtn}`}
                            >
                                <Phone className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                                <span className="truncate">
                                    {secondaryCta === 'Call store'
                                        ? 'Call store'
                                        : 'Call now'}
                                </span>
                            </a>
                        ) : null}
                        {showCallSecondary ? (
                            <a
                                href={tel}
                                className={`min-w-0 flex-1 sm:flex-none ${secondaryBtn}`}
                            >
                                <Phone className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                                Call
                            </a>
                        ) : null}
                        <button
                            type="button"
                            onClick={openMessage}
                            className={`min-w-0 flex-1 sm:flex-none ${secondaryBtn}`}
                        >
                            <MessageCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                            <span className="truncate">Message</span>
                        </button>
                        {secondaryCta &&
                        !ticketUrl &&
                        !showBookCta &&
                        !showCallPrimary &&
                        secondaryCta !== 'Call store' ? (
                            <a
                                href={contactHref}
                                className="hidden min-h-11 items-center justify-center rounded-full bg-olive-800/80 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-white/90 transition hover:bg-white hover:text-olive-950 sm:inline-flex sm:text-xs"
                            >
                                {secondaryCta}
                            </a>
                        ) : null}
                    </div>
                </div>
            </div>

            {lightboxIndex != null && galleryItems.length > 0 ? (
                <GalleryLightbox
                    items={galleryItems}
                    index={lightboxIndex}
                    onClose={() => setLightboxIndex(null)}
                    onIndexChange={setLightboxIndex}
                    title={listing.title}
                    padBlur
                />
            ) : null}
        </header>
    );
}

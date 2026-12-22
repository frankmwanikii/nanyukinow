import { Link } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import SiteLayout from '@/Layouts/SiteLayout';
import ListingHero from '@/Components/listing/ListingHero';
import ListingSubnav from '@/Components/listing/ListingSubnav';
import ListingActionBar from '@/Components/listing/ListingActionBar';
import RelatedListings from '@/Components/listing/RelatedListings';
import ContactInfoPage from '@/Components/listing/ContactInfoPage';
import MessageListingModal from '@/Components/listing/MessageListingModal';
import MobileStickyCta from '@/Components/listing/MobileStickyCta';
import ProductsPage from '@/Components/listing/ProductsPage';
import ServicesPage from '@/Components/listing/ServicesPage';
import PortfolioPage from '@/Components/listing/PortfolioPage';
import ReviewsPage from '@/Components/listing/ReviewsPage';
import { renderListingSection } from '@/Components/listing/renderListingSection';
import { DetailSectionToneContext } from '@/Components/listing/DetailSection';
import { getListingDetail } from '@/data/listingDetails';
import { getLayoutForListing } from '@/data/listingLayouts';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { shareSnippet } from '@/utils/shareMeta';

function readTabFromHash(allowed) {
    if (typeof window === 'undefined') return 'overview';
    const hash = window.location.hash.replace('#', '');
    return allowed.has(hash) ? hash : 'overview';
}

/**
 * Listing overview: open main column (no boxed cards) + quiet side rail.
 * About always leads. On mobile, hours sit near the bottom (before map).
 */
function ListingOverview({ listing, layout }) {
    const sideHasHours = (layout.side || []).includes('hours');
    const mainKeys = layout.main || [];
    const mobileMainKeys = useMemo(() => {
        if (!sideHasHours) {
            return mainKeys;
        }
        const keys = mainKeys.filter((key) => key !== 'hours');
        const mapIdx = keys.indexOf('map');
        if (mapIdx >= 0) {
            keys.splice(mapIdx, 0, 'hours');
        } else {
            keys.push('hours');
        }
        return keys;
    }, [mainKeys, sideHasHours]);

    return (
        <div className="mx-auto grid max-w-site gap-5 px-4 sm:gap-6 sm:px-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)] lg:items-start lg:gap-8">
            <DetailSectionToneContext.Provider value="open">
                <div className="flex min-w-0 flex-col divide-y divide-olive-900/15 lg:hidden">
                    {mobileMainKeys.map((key) =>
                        renderListingSection(key, listing),
                    )}
                </div>
                <div className="hidden min-w-0 flex-col divide-y divide-olive-900/15 lg:flex">
                    {mainKeys.map((key) =>
                        renderListingSection(key, listing),
                    )}
                </div>
            </DetailSectionToneContext.Provider>

            <DetailSectionToneContext.Provider value="rail">
                <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-36">
                    {layout.side.map((key) => (
                        <div
                            key={key}
                            className={
                                key === 'hours' ? 'hidden lg:block' : undefined
                            }
                        >
                            {renderListingSection(key, listing)}
                        </div>
                    ))}
                </aside>
            </DetailSectionToneContext.Provider>
        </div>
    );
}

export default function ListingShow({
    viewerHasReviewed = false,
    slug,
    listing: serverListing = null,
    related: serverRelated = [],
    preview = false,
    previewStatus = null,
}) {
    const listing = useMemo(() => {
        if (!serverListing) return null;
        return getListingDetail(serverListing);
    }, [serverListing]);
    const layout = useMemo(() => listing && getLayoutForListing(listing), [listing]);
    const subnav = useMemo(() => {
        const items = layout?.subnav || [];
        const hasProducts =
            Array.isArray(listing?.products) && listing.products.length > 0;
        const hasServices =
            Array.isArray(listing?.services) &&
            listing.services.some(
                (s) => s?.name || s?.title || typeof s === 'string',
            );
        const hasPortfolio =
            Array.isArray(listing?.portfolio) &&
            listing.portfolio.some(
                (p) =>
                    p?.title ||
                    p?.url ||
                    p?.image ||
                    p?.description ||
                    (Array.isArray(p?.images) && p.images.length),
            );
        return items.filter((t) => {
            if (t.id === 'products') return hasProducts;
            if (t.id === 'services') return hasServices;
            if (t.id === 'portfolio') return hasPortfolio;
            return true;
        });
    }, [layout, listing]);
    const allowedTabs = useMemo(() => {
        const ids = subnav.map((t) => t.id);
        return new Set(ids.length ? ids : ['overview', 'contact', 'reviews']);
    }, [subnav]);

    const [tab, setTab] = useState(() => readTabFromHash(allowedTabs));
    const [messageOpen, setMessageOpen] = useState(false);

    useEffect(() => {
        setTab(readTabFromHash(allowedTabs));
        const onHash = () => setTab(readTabFromHash(allowedTabs));
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, [allowedTabs, slug]);

    useEffect(() => {
        if (!listing) return;

        trackAnalyticsEvent('Listing View', {
            listing_id: String(listing.id || ''),
            listing_slug: listing.slug || slug || '',
        });
    }, [listing, slug]);

    const changeTab = (next) => {
        if (!allowedTabs.has(next)) return;
        setTab(next);
        if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', `#${next}`);
            // Land on the tab content, not the hero cover.
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    document
                        .getElementById('listing-tab-panel')
                        ?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                        });
                });
            });
        }
    };

    if (!listing) {
        return (
            <SiteLayout title="Listing not found" compactNav>
                <section className="mx-auto max-w-2xl px-4 py-28 text-center sm:px-6">
                    <h1 className="font-display text-3xl font-semibold text-earth-dusk">
                        Listing not found
                    </h1>
                    <p className="mt-3 text-earth-dusk/80">
                        That listing may have moved or isn’t published yet.
                    </p>
                    <Link
                        href="/explore"
                        className="inline-flex mt-8 rounded-full bg-olive-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-mustard hover:text-olive-950"
                    >
                        Back to explore
                    </Link>
                </section>
            </SiteLayout>
        );
    }

    const related = (serverRelated || []).slice(0, 3).map((item) =>
        getListingDetail(item),
    );
    const aboutSnippet =
        shareSnippet(
            listing.about || listing.description || listing.tagline,
        ) || undefined;
    const shareImage = listing.image || listing.eventPoster || undefined;
    const shareUrl = listing.slug ? `/listings/${listing.slug}` : undefined;

    return (
        <SiteLayout
            title={listing.title}
            description={aboutSnippet}
            image={shareImage}
            url={shareUrl}
            compactNav
        >
            {preview ? (
                <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-sm font-semibold text-amber-950 sm:px-6">
                    Preview only — this listing is{' '}
                    <span className="capitalize">
                        {previewStatus || 'unpublished'}
                    </span>{' '}
                    and not visible to the public.
                </div>
            ) : null}
            <ListingHero
                listing={listing}
                secondaryCta={layout.ctaSecondary}
                onMessage={() => setMessageOpen(true)}
            />
            <ListingSubnav
                items={subnav}
                active={tab}
                onChange={changeTab}
            />
            <ListingActionBar listing={listing} />
            <MessageListingModal
                open={messageOpen}
                onClose={() => setMessageOpen(false)}
                listing={listing}
            />
            <MobileStickyCta
                listing={listing}
                secondaryCta={layout.ctaSecondary}
                onMessage={() => setMessageOpen(true)}
                tab={tab}
            />

            <div
                id="listing-tab-panel"
                className="scroll-mt-[7.25rem] bg-white pb-[calc(8rem+env(safe-area-inset-bottom,0px))] pt-4 sm:scroll-mt-[8rem] sm:pt-6 lg:pb-14"
            >
                {tab === 'overview' ? (
                    <ListingOverview listing={listing} layout={layout} />
                ) : null}

                {tab === 'contact' ? (
                    <ContactInfoPage listing={listing} />
                ) : null}

                {tab === 'products' ? (
                    <ProductsPage listing={listing} />
                ) : null}

                {tab === 'services' ? (
                    <ServicesPage listing={listing} />
                ) : null}

                {tab === 'portfolio' ? (
                    <PortfolioPage listing={listing} />
                ) : null}

                {tab === 'reviews' ? (
                    <ReviewsPage
                        listing={listing}
                        viewerHasReviewed={viewerHasReviewed}
                    />
                ) : null}
            </div>

            <div className="pb-[calc(3.75rem)] lg:pb-0">
                <RelatedListings listings={related} />
            </div>
        </SiteLayout>
    );
}

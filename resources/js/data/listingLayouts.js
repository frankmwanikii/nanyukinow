/**
 * Per-category section order for listing detail pages.
 * Omit a key (or leave detail data empty) and the section collapses —
 * live listings never invent placeholder content for empty fields.
 *
 * About is always first in `main` so it leads the Overview on every
 * category (mobile and desktop). Hours never lead: on mobile they are
 * injected before map (or at the end of main); on desktop they stay in
 * the side rail.
 *
 * Map sits in `main` as Getting here (Stay-style open layout). Side rail
 * keeps hours, payments, host/agent, and event schedule.
 */

import { resolveListingTier } from '@/data/listingTier';

/** Shared page tabs — Overview = full listing, Contact & Reviews are dedicated pages. */
export const listingPageTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'contact', label: 'Contact info' },
    { id: 'reviews', label: 'Reviews' },
];

/** Shopping adds a Products tab between Contact and Reviews. */
export const shoppingPageTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'contact', label: 'Contact info' },
    { id: 'products', label: 'Products' },
    { id: 'reviews', label: 'Reviews' },
];

/** Services adds Services and Portfolio tabs between Contact and Reviews. */
export const servicesPageTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'contact', label: 'Contact info' },
    { id: 'services', label: 'Services' },
    { id: 'portfolio', label: 'Portfolio' },
    { id: 'reviews', label: 'Reviews' },
];

export const categoryLayouts = {
    eatDrink: {
        subnav: listingPageTabs,
        main: [
            'about',
            'visualTour',
            'video',
            'deals',
            'menus',
            'facts',
            'amenities',
            'eventSchedule',
            'map',
        ],
        side: ['hours', 'payments'],
        ctaSecondary: null,
    },
    stay: {
        subnav: listingPageTabs,
        main: [
            'about',
            'visualTour',
            'video',
            'deals',
            'roomTypes',
            'facts',
            'amenities',
            'included',
            'highlights',
            'houseRules',
            'map',
        ],
        side: ['hours', 'payments', 'host'],
        ctaSecondary: 'Book',
    },
    thingsToDo: {
        subnav: listingPageTabs,
        main: [
            'about',
            'visualTour',
            'video',
            'deals',
            'facts',
            'charges',
            'included',
            'bring',
            'amenities',
            'map',
        ],
        side: ['hours', 'payments'],
        ctaSecondary: 'Enquire',
    },
    services: {
        subnav: servicesPageTabs,
        main: [
            'about',
            'offerings',
            'facts',
            'credentials',
            'visualTour',
            'video',
            'deals',
            'map',
        ],
        side: ['hours', 'payments'],
        ctaSecondary: 'Request service',
    },
    shopping: {
        subnav: shoppingPageTabs,
        main: [
            'about',
            'visualTour',
            'video',
            'deals',
            'facts',
            'amenities',
            'brands',
            'map',
        ],
        side: ['hours', 'payments'],
        ctaSecondary: 'Call store',
    },
    properties: {
        subnav: listingPageTabs,
        main: [
            'about',
            'visualTour',
            'video',
            'facts',
            'amenities',
            'highlights',
            'map',
        ],
        side: ['agent', 'payments'],
        ctaSecondary: 'Contact agent',
    },
    events: {
        subnav: listingPageTabs,
        main: [
            'about',
            'visualTour',
            'eventWhen',
            'eventWhere',
            'eventTickets',
            'eventDressCode',
            'amenities',
            'sponsors',
            'agenda',
            'video',
            'map',
        ],
        side: ['eventSchedule', 'payments', 'eventOrganiser'],
        ctaSecondary: 'Get tickets',
    },
};

export function getLayoutForListing({
    categoryKey,
    tier,
    lat,
    lng,
    address,
    branches,
}) {
    const layout = categoryLayouts[categoryKey] ?? categoryLayouts.eatDrink;
    const branchList = Array.isArray(branches) ? branches : [];
    const hasBranchPin = branchList.some(
        (branch) => branch?.latitude != null && branch?.longitude != null,
    );
    const mapUnlocked =
        ((lat != null && lng != null) || hasBranchPin) &&
        !resolveListingTier(categoryKey, tier).mapLocked;
    const hasAddress =
        Boolean(String(address || '').trim()) ||
        branchList.some((branch) => String(branch?.address || '').trim());

    // Paid tiers with a pin get the interactive map. Free (and pin-less)
    // listings still keep Getting here when a physical address is saved.
    if (mapUnlocked || hasAddress) {
        return layout;
    }

    return { ...layout, main: layout.main.filter((section) => section !== 'map') };
}

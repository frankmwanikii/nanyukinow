import { normalizeGallerySpaces } from '@/data/listingDetails';

/**
 * Flat lightbox items for a listing: gallery spaces, then hero cover if missing.
 *
 * @returns {Array<{ src: string, alt?: string, label?: string }>}
 */
export function listingGalleryItems(listing) {
    if (!listing) {
        return [];
    }

    const spaces = normalizeGallerySpaces(listing.gallery);
    const items = [];
    const seen = new Set();

    for (const space of spaces) {
        for (const src of space.images || []) {
            if (!src || seen.has(src)) {
                continue;
            }
            seen.add(src);
            items.push({
                src,
                alt: listing.title || '',
                label: space.label || undefined,
            });
        }
    }

    const hero =
        listing.categoryKey === 'events'
            ? listing.eventPoster || listing.image
            : listing.image || listing.eventPoster;

    if (hero && !seen.has(hero)) {
        items.unshift({
            src: hero,
            alt: listing.title || '',
            label: 'Cover',
        });
    }

    return items;
}

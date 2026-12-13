import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { runnerImport } from 'vite';

const config = { resolve: { alias: { '@': resolve('resources/js') } } };
const { module: { getListingDetail } } = await runnerImport('./resources/js/data/listingDetails.js', config);
const { module: { categoryLayouts, getLayoutForListing } } = await runnerImport('./resources/js/data/listingLayouts.js', config);

function hasDirections(listing) {
    const detail = getListingDetail({ location: 'Nanyuki', claim_status: 'claimed', ...listing });
    return getLayoutForListing(detail).main.includes('map');
}

test('only map-enabled tiers include the directions section with a saved pin', () => {
    for (const categoryKey of Object.keys(categoryLayouts)) {
        const pin = { categoryKey, latitude: '0', longitude: '37.07' };
        assert.equal(hasDirections({ ...pin, tier: 'free', priority: 4 }), false, categoryKey);
        assert.equal(hasDirections({ ...pin, tier: 'featured' }), true, categoryKey);
        assert.equal(hasDirections({ ...pin, tier: 'premium' }), true, categoryKey);
    }
});

test('a pinned extra location keeps the map on map-enabled tiers', () => {
    const branches = [{ label: 'Timau', latitude: 0.08, longitude: 37.24 }];
    assert.equal(
        hasDirections({ categoryKey: 'eatDrink', tier: 'premium', branches }),
        true,
    );
});

test('a saved physical address keeps Getting here even without a map pin', () => {
    for (const categoryKey of Object.keys(categoryLayouts)) {
        assert.equal(
            hasDirections({
                categoryKey,
                tier: 'free',
                address: 'Cedar Mall entrance',
                latitude: null,
                longitude: null,
            }),
            true,
            categoryKey,
        );
    }
});

test('a paid listing needs both saved coordinates, even if its town has demo coordinates', () => {
    const listing = { categoryKey: 'eatDrink', tier: 'premium', latitude: null, longitude: null };
    assert.equal(hasDirections(listing), false);
    assert.equal(hasDirections({ ...listing, longitude: '37.07' }), false);
    assert.equal(hasDirections({ ...listing, latitude: '0' }), false);
});

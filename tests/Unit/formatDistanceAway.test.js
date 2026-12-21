import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { runnerImport } from 'vite';

const config = { resolve: { alias: { '@': resolve('resources/js') } } };
const {
    module: { formatDistanceAway, distanceKm },
} = await runnerImport('./resources/js/data/listings.js', config);

test('formatDistanceAway uses metres under 1 km', () => {
    assert.equal(formatDistanceAway(0.35), '350 m away');
    assert.equal(formatDistanceAway(0), '1 m away');
});

test('formatDistanceAway rounds far distances to whole kilometres', () => {
    assert.equal(formatDistanceAway(2.4), '2.4 km away');
    assert.equal(formatDistanceAway(20.4), '20 km away');
});

test('distanceKm matches a known Nanyuki to Timau ballpark', () => {
    const km = distanceKm(-0.0167, 37.0728, 0.082, 37.239);
    assert.ok(km > 15 && km < 35, `unexpected distance ${km}`);
});

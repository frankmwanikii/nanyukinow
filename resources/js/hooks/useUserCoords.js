import { useEffect, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'nn:user-coords-v1';
const MAX_AGE_MS = 15 * 60 * 1000;

/** @type {{ coords: { lat: number, lng: number } | null, status: 'idle' | 'loading' | 'ready' | 'denied' | 'unsupported', error: Error | null }} */
let state = {
    coords: null,
    status: 'idle',
    error: null,
};

const listeners = new Set();
let inflight = null;

function emit() {
    listeners.forEach((listener) => listener());
}

function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function getSnapshot() {
    return state;
}

function getServerSnapshot() {
    return state;
}

function readStored() {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw);
        if (
            !Number.isFinite(Number(parsed?.lat)) ||
            !Number.isFinite(Number(parsed?.lng)) ||
            !Number.isFinite(Number(parsed?.at))
        ) {
            return null;
        }
        if (Date.now() - Number(parsed.at) > MAX_AGE_MS) {
            return null;
        }
        return {
            lat: Number(parsed.lat),
            lng: Number(parsed.lng),
        };
    } catch {
        return null;
    }
}

function writeStored(coords) {
    try {
        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ ...coords, at: Date.now() }),
        );
    } catch {
        // Private mode / quota — live coords still work for this session.
    }
}

/**
 * One shared geolocation request for the whole site (cards, Explore Near me).
 */
export function ensureUserCoords() {
    if (state.coords && state.status === 'ready') {
        return Promise.resolve(state.coords);
    }

    const stored = readStored();
    if (stored) {
        state = { coords: stored, status: 'ready', error: null };
        emit();
        return Promise.resolve(stored);
    }

    if (inflight) {
        return inflight;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
        state = {
            coords: null,
            status: 'unsupported',
            error: new Error('Geolocation is not supported.'),
        };
        emit();
        return Promise.reject(state.error);
    }

    state = { ...state, status: 'loading', error: null };
    emit();

    inflight = new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const coords = {
                    lat: Number(position.coords.latitude.toFixed(7)),
                    lng: Number(position.coords.longitude.toFixed(7)),
                };
                writeStored(coords);
                state = { coords, status: 'ready', error: null };
                inflight = null;
                emit();
                resolve(coords);
            },
            (error) => {
                const err =
                    error instanceof Error
                        ? error
                        : new Error('Location permission denied.');
                state = { coords: null, status: 'denied', error: err };
                inflight = null;
                emit();
                reject(err);
            },
            {
                enableHighAccuracy: true,
                timeout: 15_000,
                maximumAge: 60_000,
            },
        );
    });

    return inflight;
}

/** Subscribe to the shared device position used for card distances. */
export function useUserCoords() {
    const snapshot = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    useEffect(() => {
        ensureUserCoords().catch(() => {
            // Permission denied / unsupported: cards simply omit distance.
        });
    }, []);

    return snapshot;
}

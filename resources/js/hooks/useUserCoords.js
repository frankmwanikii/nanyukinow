import { useEffect, useSyncExternalStore } from 'react';

const COORDS_KEY = 'nn:user-coords-v1';
const SOFT_ASK_KEY = 'nn:location-soft-ask-v1';
const MAX_AGE_MS = 15 * 60 * 1000;

/**
 * @typedef {'idle' | 'prompt' | 'loading' | 'ready' | 'denied' | 'unsupported' | 'dismissed'} UserCoordsStatus
 * @typedef {{ coords: { lat: number, lng: number } | null, status: UserCoordsStatus, error: Error | null, softAskOpen: boolean }} UserCoordsState
 */

/** @type {UserCoordsState} */
let state = {
    coords: null,
    status: 'idle',
    error: null,
    softAskOpen: false,
};

const listeners = new Set();
let inflight = null;
let bootstrapped = false;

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

function readStoredCoords() {
    try {
        const raw = sessionStorage.getItem(COORDS_KEY);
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

function writeStoredCoords(coords) {
    try {
        sessionStorage.setItem(
            COORDS_KEY,
            JSON.stringify({ ...coords, at: Date.now() }),
        );
    } catch {
        // Private mode / quota — live coords still work for this session.
    }
}

function readSoftAskChoice() {
    try {
        return sessionStorage.getItem(SOFT_ASK_KEY);
    } catch {
        return null;
    }
}

function writeSoftAskChoice(choice) {
    try {
        sessionStorage.setItem(SOFT_ASK_KEY, choice);
    } catch {
        // ignore
    }
}

async function queryPermission() {
    try {
        if (!navigator?.permissions?.query) {
            return 'prompt';
        }
        const result = await navigator.permissions.query({
            name: 'geolocation',
        });
        return result.state;
    } catch {
        return 'prompt';
    }
}

function setState(partial) {
    state = { ...state, ...partial };
    emit();
}

/**
 * One shared geolocation request for the whole site (cards, Explore Near me).
 * Triggers the browser permission UI. Prefer acceptLocationSoftAsk() from UI.
 */
export function ensureUserCoords() {
    if (state.coords && state.status === 'ready') {
        return Promise.resolve(state.coords);
    }

    const stored = readStoredCoords();
    if (stored) {
        setState({
            coords: stored,
            status: 'ready',
            error: null,
            softAskOpen: false,
        });
        return Promise.resolve(stored);
    }

    if (inflight) {
        return inflight;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setState({
            coords: null,
            status: 'unsupported',
            error: new Error('Geolocation is not supported.'),
            softAskOpen: false,
        });
        return Promise.reject(state.error);
    }

    setState({ status: 'loading', error: null, softAskOpen: false });

    inflight = new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const coords = {
                    lat: Number(position.coords.latitude.toFixed(7)),
                    lng: Number(position.coords.longitude.toFixed(7)),
                };
                writeStoredCoords(coords);
                writeSoftAskChoice('accepted');
                setState({
                    coords,
                    status: 'ready',
                    error: null,
                    softAskOpen: false,
                });
                inflight = null;
                resolve(coords);
            },
            (error) => {
                const err =
                    error instanceof Error
                        ? error
                        : new Error('Location permission denied.');
                writeSoftAskChoice('denied');
                setState({
                    coords: null,
                    status: 'denied',
                    error: err,
                    softAskOpen: false,
                });
                inflight = null;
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

/** User accepted the branded soft ask. Opens the browser location prompt. */
export function acceptLocationSoftAsk() {
    writeSoftAskChoice('accepted');
    return ensureUserCoords();
}

/** User skipped the branded soft ask for this session. */
export function dismissLocationSoftAsk() {
    writeSoftAskChoice('dismissed');
    setState({ softAskOpen: false, status: 'dismissed' });
}

/**
 * Decide whether to show the branded soft ask or hydrate quietly.
 * Does not open the browser prompt by itself.
 */
export async function bootstrapUserCoords() {
    if (bootstrapped) {
        return state;
    }
    bootstrapped = true;

    const stored = readStoredCoords();
    if (stored) {
        setState({
            coords: stored,
            status: 'ready',
            error: null,
            softAskOpen: false,
        });
        return state;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setState({
            coords: null,
            status: 'unsupported',
            softAskOpen: false,
        });
        return state;
    }

    const permission = await queryPermission();
    if (permission === 'granted') {
        try {
            await ensureUserCoords();
        } catch {
            // leave denied/unsupported from ensureUserCoords
        }
        return state;
    }

    if (permission === 'denied') {
        setState({
            coords: null,
            status: 'denied',
            softAskOpen: false,
        });
        return state;
    }

    const choice = readSoftAskChoice();
    if (choice === 'dismissed' || choice === 'denied') {
        setState({
            coords: null,
            status: choice === 'denied' ? 'denied' : 'dismissed',
            softAskOpen: false,
        });
        return state;
    }

    // Show branded soft ask; browser dialog waits for Accept.
    setState({ status: 'prompt', softAskOpen: true });
    return state;
}

/** Subscribe to the shared device position used for card distances. */
export function useUserCoords() {
    const snapshot = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    useEffect(() => {
        bootstrapUserCoords().catch(() => {});
    }, []);

    return snapshot;
}

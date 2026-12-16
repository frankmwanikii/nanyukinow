import { router } from '@inertiajs/react';

function toGaEventName(name) {
    const normalized = String(name || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40);

    return normalized || 'custom_event';
}

function pushDataLayer(payload) {
    if (typeof window === 'undefined') {
        return;
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
}

/**
 * Track a named product event in Plausible and Google Tag Manager / gtag.
 */
export function trackAnalyticsEvent(name, props = {}) {
    if (typeof window === 'undefined') {
        return;
    }

    if (typeof window.plausible === 'function') {
        window.plausible(name, { props });
    }

    const eventName = toGaEventName(name);

    pushDataLayer({
        event: eventName,
        event_label: name,
        ...props,
    });

    if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, {
            event_label: name,
            ...props,
        });
    }
}

/**
 * Send a virtual page view for Inertia SPA navigations.
 */
export function trackPageView({ url, title } = {}) {
    if (typeof window === 'undefined') {
        return;
    }

    const pagePath = url || `${window.location.pathname}${window.location.search}`;
    const pageTitle = title || document.title;
    const pageLocation = `${window.location.origin}${pagePath}`;

    pushDataLayer({
        event: 'page_view',
        page_path: pagePath,
        page_title: pageTitle,
        page_location: pageLocation,
    });

    if (typeof window.gtag === 'function') {
        window.gtag('event', 'page_view', {
            page_path: pagePath,
            page_title: pageTitle,
            page_location: pageLocation,
        });
    }
}

/**
 * Wire Inertia navigations so GTM/GA keep receiving page views after the first load.
 */
export function initAnalytics() {
    if (typeof window === 'undefined') {
        return;
    }

    let isFirstNavigate = true;

    router.on('navigate', (event) => {
        if (isFirstNavigate) {
            isFirstNavigate = false;
            return;
        }

        trackPageView({
            url: event.detail?.page?.url,
            title: document.title,
        });
    });
}

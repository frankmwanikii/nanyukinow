/**
 * Keep the document at the top on cold load / hard refresh.
 * Mobile browsers often restore a mid-page position after layout settles.
 */

function hasHash() {
    return typeof window !== 'undefined' && Boolean(window.location.hash);
}

export function forceScrollTop() {
    if (typeof window === 'undefined' || hasHash()) {
        return;
    }

    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.scrollTop = 0;
    if (document.body) {
        document.body.scrollTop = 0;
    }
    html.style.scrollBehavior = previous;
}

/**
 * Re-pin to top until the page settles or the user scrolls.
 * Call once from the app bootstrap.
 */
export function pinScrollTopOnLoad({ settleMs = 900 } = {}) {
    if (typeof window === 'undefined' || hasHash()) {
        return () => {};
    }

    if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
    }

    let active = true;

    const pin = () => {
        if (!active || hasHash()) {
            return;
        }
        forceScrollTop();
    };

    const release = () => {
        active = false;
        window.clearInterval(intervalId);
        window.clearTimeout(releaseTimer);
        window.removeEventListener('wheel', release);
        window.removeEventListener('touchmove', release);
        window.removeEventListener('pointerdown', release);
        window.removeEventListener('keydown', release);
        document.documentElement.classList.add('nn-scroll-ready');
    };

    pin();
    const intervalId = window.setInterval(pin, 50);
    const releaseTimer = window.setTimeout(release, settleMs);

    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('touchmove', release, { passive: true });
    window.addEventListener('pointerdown', release, { passive: true });
    window.addEventListener('keydown', release);

    window.addEventListener('load', pin, { once: true });
    window.addEventListener(
        'pageshow',
        (event) => {
            if (event.persisted) {
                pin();
            }
        },
        { passive: true },
    );

    requestAnimationFrame(() => {
        pin();
        requestAnimationFrame(pin);
    });

    return release;
}

import { useEffect, useRef, useState } from 'react';
import MediaNavButton from '@/Components/site/MediaNavButton';

const NAV_OFFSET_FALLBACK = 68;
const HINT_MS = 2200;

function useSiteNavOffset() {
    const [offset, setOffset] = useState(NAV_OFFSET_FALLBACK);

    useEffect(() => {
        const el = document.querySelector('[data-site-nav]');
        if (!el) {
            return undefined;
        }

        const update = () => {
            const height = Math.ceil(el.getBoundingClientRect().height);
            if (height > 0) {
                setOffset(height);
            }
        };

        update();
        const observer =
            typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(update)
                : null;
        observer?.observe(el);
        window.addEventListener('resize', update);

        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', update);
        };
    }, []);

    return offset;
}

export default function ListingSubnav({
    items = [],
    active = null,
    onChange,
}) {
    const navOffset = useSiteNavOffset();
    const scrollerRef = useRef(null);
    const hideTimerRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [hintsVisible, setHintsVisible] = useState(false);

    const updateScrollHints = () => {
        const el = scrollerRef.current;
        if (!el) return;
        const max = el.scrollWidth - el.clientWidth;
        const overflow = max > 4;
        setCanScrollLeft(overflow && el.scrollLeft > 4);
        setCanScrollRight(overflow && el.scrollLeft < max - 4);
        return overflow;
    };

    const revealHints = () => {
        if (!updateScrollHints()) {
            setHintsVisible(false);
            return;
        }
        setHintsVisible(true);
        if (hideTimerRef.current) {
            window.clearTimeout(hideTimerRef.current);
        }
        hideTimerRef.current = window.setTimeout(() => {
            setHintsVisible(false);
        }, HINT_MS);
    };

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return undefined;

        const onScroll = () => {
            updateScrollHints();
            revealHints();
        };

        // Let layout settle, then flash arrows if the row can scroll.
        const boot = window.setTimeout(revealHints, 80);
        el.addEventListener('scroll', onScroll, { passive: true });
        const observer =
            typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(() => {
                      if (updateScrollHints()) {
                          revealHints();
                      } else {
                          setHintsVisible(false);
                      }
                  })
                : null;
        observer?.observe(el);

        return () => {
            window.clearTimeout(boot);
            if (hideTimerRef.current) {
                window.clearTimeout(hideTimerRef.current);
            }
            el.removeEventListener('scroll', onScroll);
            observer?.disconnect();
        };
        // Re-check when the tab set changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items]);

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        const activeTab = el.querySelector('[data-subnav-tab="active"]');
        if (activeTab) {
            // Horizontal only. scrollIntoView can yank the page up to the cover.
            const target =
                activeTab.offsetLeft -
                (el.clientWidth - activeTab.offsetWidth) / 2;
            el.scrollTo({
                left: Math.max(0, target),
                behavior: 'smooth',
            });
        }
        revealHints();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active]);

    if (!items.length) return null;

    const scrollBy = (direction) => {
        const el = scrollerRef.current;
        if (!el) return;
        el.scrollBy({
            left: direction * Math.min(200, el.clientWidth * 0.55),
            behavior: 'smooth',
        });
        revealHints();
    };

    const showLeft = hintsVisible && canScrollLeft;
    const showRight = hintsVisible && canScrollRight;

    return (
        <nav
            className="sticky z-[1090] w-full border-b border-olive-200 bg-white shadow-[0_1px_0_rgba(28,23,18,0.06)]"
            style={{ backgroundColor: '#ffffff', top: navOffset }}
            aria-label="Listing pages"
            onPointerDown={revealHints}
        >
            <div className="relative">
                <div
                    ref={scrollerRef}
                    className="overflow-x-auto overscroll-x-contain px-4 py-3.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:px-6 sm:py-4 [&::-webkit-scrollbar]:hidden"
                >
                    <div className="mx-auto flex w-max min-w-full max-w-site flex-nowrap items-center justify-start gap-1 sm:justify-center sm:gap-1.5">
                        {items.map((item) => {
                            const isActive = active === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    data-subnav-tab={
                                        isActive ? 'active' : undefined
                                    }
                                    onClick={() => onChange?.(item.id)}
                                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                                        isActive
                                            ? 'bg-olive-700 text-white shadow-soft'
                                            : 'text-olive-700 hover:bg-olive-50'
                                    }`}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mobile-only fading arrows when the tab row overflows. */}
                <div
                    className={`pointer-events-none absolute inset-y-0 left-0 z-[1] flex items-center bg-gradient-to-r from-white via-white/90 to-transparent pl-1.5 transition duration-200 sm:hidden ${
                        showLeft ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <MediaNavButton
                        direction="prev"
                        label="Scroll listing pages left"
                        disabled={!showLeft}
                        className="pointer-events-auto"
                        onClick={(e) => {
                            e.stopPropagation();
                            scrollBy(-1);
                        }}
                    />
                </div>
                <div
                    className={`pointer-events-none absolute inset-y-0 right-0 z-[1] flex items-center justify-end bg-gradient-to-l from-white via-white/90 to-transparent pr-1.5 transition duration-200 sm:hidden ${
                        showRight ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <MediaNavButton
                        direction="next"
                        label="Scroll listing pages right"
                        disabled={!showRight}
                        className="pointer-events-auto"
                        onClick={(e) => {
                            e.stopPropagation();
                            scrollBy(1);
                        }}
                    />
                </div>
            </div>
        </nav>
    );
}

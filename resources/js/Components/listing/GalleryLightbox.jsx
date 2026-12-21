import { createPortal } from 'react-dom';
import { useEffect, useId, useMemo, useRef } from 'react';
import CloseButton from '@/Components/site/CloseButton';
import MediaNavButton from '@/Components/site/MediaNavButton';

/**
 * Full-viewport photo viewer. Images are centered; prev/next sit outside the
 * snap scroller so desktop clicks cannot fight scroll-into-view. Chrome sits
 * as overlays. Smooth snap-scroll between photos (swipe, arrows, keyboard).
 *
 * items: [{ src, label?, alt? }]
 */
export default function GalleryLightbox({
    items = [],
    index = 0,
    onClose,
    onIndexChange,
    title,
    meta,
    footer = null,
    /** Desktop only: blurred cover of the current image behind portrait frames. */
    padBlur = false,
}) {
    const titleId = useId();
    const safeIndex =
        items.length > 0
            ? Math.min(Math.max(index, 0), items.length - 1)
            : 0;
    const item = items[safeIndex] || null;
    const hasNav = items.length > 1;
    const scrollerRef = useRef(null);
    const ignoreScrollRef = useRef(false);
    const scrollSyncTimerRef = useRef(null);
    const indexRef = useRef(safeIndex);
    indexRef.current = safeIndex;

    const itemsSignature = useMemo(
        () => items.map((slide) => slide?.src || '').join('\0'),
        [items],
    );

    const goTo = (nextIndex, { smooth = true } = {}) => {
        if (!hasNav) return;
        const el = scrollerRef.current;
        const clamped =
            ((nextIndex % items.length) + items.length) % items.length;
        if (el) {
            ignoreScrollRef.current = true;
            el.scrollTo({
                left: clamped * el.clientWidth,
                behavior: smooth ? 'smooth' : 'auto',
            });
            window.clearTimeout(scrollSyncTimerRef.current);
            scrollSyncTimerRef.current = window.setTimeout(() => {
                ignoreScrollRef.current = false;
            }, smooth ? 420 : 40);
        }
        if (clamped !== indexRef.current) {
            onIndexChange?.(clamped);
        }
    };

    const goPrev = () => goTo(indexRef.current - 1);
    const goNext = () => goTo(indexRef.current + 1);

    useEffect(() => {
        if (!item) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKey = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose?.();
            } else if (e.key === 'ArrowLeft' && hasNav) {
                e.preventDefault();
                goTo(indexRef.current - 1);
            } else if (e.key === 'ArrowRight' && hasNav) {
                e.preventDefault();
                goTo(indexRef.current + 1);
            }
        };

        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
            window.clearTimeout(scrollSyncTimerRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item, hasNav, items.length, onClose]);

    // Keep the scroller aligned when the parent index changes (arrows / keyboard).
    useEffect(() => {
        const el = scrollerRef.current;
        if (!el || !hasNav) return;
        const width = el.clientWidth || 1;
        const expected = safeIndex * width;
        if (Math.abs(el.scrollLeft - expected) > 2) {
            ignoreScrollRef.current = true;
            el.scrollTo({ left: expected, behavior: 'smooth' });
            window.clearTimeout(scrollSyncTimerRef.current);
            scrollSyncTimerRef.current = window.setTimeout(() => {
                ignoreScrollRef.current = false;
            }, 420);
        }
    }, [safeIndex, hasNav, items.length]);

    // Jump to the opening index without animating from zero.
    // Depend on slide sources, not array identity, so parent re-renders
    // (e.g. index updates) do not cancel an in-flight scroll.
    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        ignoreScrollRef.current = true;
        el.scrollTo({
            left: indexRef.current * (el.clientWidth || 0),
            behavior: 'auto',
        });
        const t = window.setTimeout(() => {
            ignoreScrollRef.current = false;
        }, 40);
        return () => window.clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsSignature]);

    const onScroll = () => {
        if (ignoreScrollRef.current) return;
        const el = scrollerRef.current;
        if (!el) return;
        const width = el.clientWidth;
        if (!width) return;
        const next = Math.round(el.scrollLeft / width);
        const clamped = Math.min(Math.max(next, 0), items.length - 1);
        if (clamped !== indexRef.current) {
            onIndexChange?.(clamped);
        }
    };

    if (!item || typeof document === 'undefined') return null;

    const heading = title || item.label || 'Photo';
    const subtitle =
        meta ||
        (items.length > 1 ? `${safeIndex + 1} / ${items.length}` : null);

    return createPortal(
        <div
            className="fixed inset-0 z-[1200] bg-black"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
        >
            {padBlur ? (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                    <img
                        key={`blur-${item.src}`}
                        src={item.src}
                        alt=""
                        className="h-full w-full scale-125 object-cover blur-3xl brightness-75 saturate-125 transition-opacity duration-300"
                        draggable={false}
                    />
                    <div className="absolute inset-0 bg-black/35" />
                </div>
            ) : null}

            <div
                ref={scrollerRef}
                onScroll={onScroll}
                className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{
                    WebkitOverflowScrolling: 'touch',
                    scrollBehavior: 'smooth',
                }}
                onClick={(e) => {
                    if (e.target === e.currentTarget) {
                        onClose?.();
                    }
                }}
            >
                {items.map((slide, slideIndex) => {
                    const slideHeading =
                        title || slide.label || heading || 'Photo';
                    return (
                        <div
                            key={`${slide.src}-${slideIndex}`}
                            className="relative flex h-full w-full min-w-full shrink-0 snap-center snap-always items-center justify-center px-3 sm:px-5"
                            onClick={(e) => {
                                if (e.target === e.currentTarget) {
                                    onClose?.();
                                }
                            }}
                        >
                            <img
                                src={slide.src}
                                alt={
                                    slide.alt ||
                                    slide.label ||
                                    slideHeading
                                }
                                className="relative z-10 max-h-[100dvh] max-w-[100vw] min-w-0 select-none object-contain"
                                draggable={false}
                                loading={
                                    Math.abs(slideIndex - safeIndex) <= 1
                                        ? 'eager'
                                        : 'lazy'
                                }
                            />
                        </div>
                    );
                })}
            </div>

            {hasNav ? (
                <>
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-30 flex items-center pl-3 sm:pl-5">
                        <MediaNavButton
                            direction="prev"
                            label="Previous photo"
                            onClick={(e) => {
                                e.stopPropagation();
                                goPrev();
                            }}
                            className="pointer-events-auto"
                        />
                    </div>
                    <div className="pointer-events-none absolute inset-y-0 right-0 z-30 flex items-center pr-3 sm:pr-5">
                        <MediaNavButton
                            direction="next"
                            label="Next photo"
                            onClick={(e) => {
                                e.stopPropagation();
                                goNext();
                            }}
                            className="pointer-events-auto"
                        />
                    </div>
                </>
            ) : null}

            <div className="pointer-events-none absolute inset-x-0 top-0 z-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <div
                    className="pointer-events-auto mx-3 flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-earth-dusk/50 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl sm:mx-5 sm:px-4 sm:py-3.5"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="min-w-0 pt-0.5">
                        <p
                            id={titleId}
                            className="truncate font-sans text-sm font-semibold text-white sm:text-base"
                        >
                            {heading}
                        </p>
                        {subtitle ? (
                            <p className="mt-0.5 text-xs font-medium text-white/60">
                                {subtitle}
                            </p>
                        ) : null}
                    </div>
                    <CloseButton
                        onClick={onClose}
                        size="md"
                        tone="onDark"
                        label="Close gallery"
                        className="rounded-full border border-white/20 bg-white/10 hover:bg-white/20"
                    />
                </div>
            </div>

            {footer ? (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <div
                        className="pointer-events-auto mx-3 rounded-2xl border border-white/15 bg-earth-dusk/50 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl sm:mx-5 sm:px-4 sm:py-3.5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {footer}
                    </div>
                </div>
            ) : null}
        </div>,
        document.body,
    );
}

import { createPortal } from 'react-dom';
import { useEffect, useId, useRef } from 'react';
import CloseButton from '@/Components/site/CloseButton';
import MediaNavButton from '@/Components/site/MediaNavButton';

/**
 * Full-viewport photo viewer. Images are centered with prev/next flanking
 * each frame (not pinned to the viewport edges). Chrome sits as overlays.
 * Smooth snap-scroll between photos (swipe, arrows, keyboard).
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
        if (clamped !== safeIndex) {
            onIndexChange?.(clamped);
        }
    };

    const goPrev = () => goTo(safeIndex - 1);
    const goNext = () => goTo(safeIndex + 1);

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
                goTo(safeIndex - 1);
            } else if (e.key === 'ArrowRight' && hasNav) {
                e.preventDefault();
                goTo(safeIndex + 1);
            }
        };

        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
            window.clearTimeout(scrollSyncTimerRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item, hasNav, items.length, onClose, onIndexChange, safeIndex]);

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
    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        ignoreScrollRef.current = true;
        el.scrollTo({
            left: safeIndex * (el.clientWidth || 0),
            behavior: 'auto',
        });
        const t = window.setTimeout(() => {
            ignoreScrollRef.current = false;
        }, 40);
        return () => window.clearTimeout(t);
        // only on mount / items identity
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items]);

    const onScroll = () => {
        if (ignoreScrollRef.current) return;
        const el = scrollerRef.current;
        if (!el) return;
        const width = el.clientWidth;
        if (!width) return;
        const next = Math.round(el.scrollLeft / width);
        const clamped = Math.min(Math.max(next, 0), items.length - 1);
        if (clamped !== safeIndex) {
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
                    // Empty gutter click closes; image area stops below.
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
                            className="relative flex h-full w-full min-w-full shrink-0 snap-center snap-always items-center justify-center gap-2 px-3 sm:gap-3 sm:px-5"
                            onClick={(e) => {
                                if (e.target === e.currentTarget) {
                                    onClose?.();
                                }
                            }}
                        >
                            {hasNav ? (
                                <MediaNavButton
                                    direction="prev"
                                    label="Previous photo"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goPrev();
                                    }}
                                    className="relative z-20 shrink-0"
                                />
                            ) : null}
                            <img
                                src={slide.src}
                                alt={
                                    slide.alt ||
                                    slide.label ||
                                    slideHeading
                                }
                                className={`relative z-10 max-h-[100dvh] min-w-0 select-none object-contain ${
                                    hasNav
                                        ? 'max-w-[calc(100vw-5.5rem)]'
                                        : 'max-w-[100vw]'
                                }`}
                                draggable={false}
                                loading={
                                    Math.abs(slideIndex - safeIndex) <= 1
                                        ? 'eager'
                                        : 'lazy'
                                }
                            />
                            {hasNav ? (
                                <MediaNavButton
                                    direction="next"
                                    label="Next photo"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goNext();
                                    }}
                                    className="relative z-20 shrink-0"
                                />
                            ) : null}
                        </div>
                    );
                })}
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/75 via-black/35 to-transparent pb-16 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <div
                    className="pointer-events-auto flex items-start justify-between gap-3 px-4 sm:px-6"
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
                        className="rounded-full bg-white/10 ring-1 ring-white/20 hover:bg-white/20"
                    />
                </div>
            </div>

            {footer ? (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-20 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <div
                        className="pointer-events-auto px-4 sm:px-6"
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

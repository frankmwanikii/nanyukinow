import { createPortal } from 'react-dom';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import CloseButton from '@/Components/site/CloseButton';
import MediaNavButton from '@/Components/site/MediaNavButton';

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function touchDistance(a, b) {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
}

function touchMidpoint(a, b) {
    return {
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
    };
}

/**
 * Pinch / double-tap zoom for one lightbox slide.
 * Keeps the focal point under the fingers so the image does not drift sideways.
 */
function ZoomableImage({
    src,
    alt,
    active,
    loading = 'lazy',
    onZoomChange,
}) {
    const frameRef = useRef(null);
    const imgRef = useRef(null);
    const scaleRef = useRef(1);
    const panRef = useRef({ x: 0, y: 0 });
    const pinchRef = useRef(null);
    const panTouchRef = useRef(null);
    const lastTapRef = useRef(0);
    const zoomedOutRef = useRef(false);

    const paint = (scale, pan) => {
        scaleRef.current = scale;
        panRef.current = pan;
        const img = imgRef.current;
        if (img) {
            img.style.transform = `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`;
        }
        const isZoomed = scale > 1.02;
        if (isZoomed !== zoomedOutRef.current) {
            zoomedOutRef.current = isZoomed;
            onZoomChange?.(isZoomed);
        }
    };

    const resetZoom = () => {
        pinchRef.current = null;
        panTouchRef.current = null;
        paint(1, { x: 0, y: 0 });
    };

    useEffect(() => {
        if (!active) {
            resetZoom();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active, src]);

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return undefined;

        const boundsFor = (scale) => {
            const rect = frame.getBoundingClientRect();
            const img = imgRef.current;
            if (!img || scale <= 1) {
                return { x: 0, y: 0 };
            }
            const overflowX = Math.max(0, (img.clientWidth * scale - rect.width) / 2);
            const overflowY = Math.max(0, (img.clientHeight * scale - rect.height) / 2);
            return { x: overflowX, y: overflowY };
        };

        const clampPan = (scale, pan) => {
            const max = boundsFor(scale);
            return {
                x: clamp(pan.x, -max.x, max.x),
                y: clamp(pan.y, -max.y, max.y),
            };
        };

        const zoomAt = (nextScale, clientX, clientY) => {
            const frameRect = frame.getBoundingClientRect();
            const originX = clientX - frameRect.left - frameRect.width / 2;
            const originY = clientY - frameRect.top - frameRect.height / 2;
            const prev = scaleRef.current;
            const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
            const ratio = scale / prev;
            const pan = clampPan(scale, {
                x: originX - (originX - panRef.current.x) * ratio,
                y: originY - (originY - panRef.current.y) * ratio,
            });
            if (scale <= 1.01) {
                paint(1, { x: 0, y: 0 });
                return;
            }
            paint(scale, pan);
        };

        const onTouchStart = (e) => {
            if (e.touches.length === 2) {
                e.preventDefault();
                const [a, b] = e.touches;
                pinchRef.current = {
                    distance: touchDistance(a, b),
                    scale: scaleRef.current,
                    mid: touchMidpoint(a, b),
                    pan: { ...panRef.current },
                };
                panTouchRef.current = null;
                return;
            }

            if (e.touches.length === 1 && scaleRef.current > 1.02) {
                const t = e.touches[0];
                panTouchRef.current = {
                    x: t.clientX,
                    y: t.clientY,
                    pan: { ...panRef.current },
                };
            }
        };

        const onTouchMove = (e) => {
            if (e.touches.length === 2 && pinchRef.current) {
                e.preventDefault();
                const [a, b] = e.touches;
                const distance = touchDistance(a, b);
                const mid = touchMidpoint(a, b);
                const start = pinchRef.current;
                if (start.distance < 1) return;
                const nextScale = start.scale * (distance / start.distance);
                zoomAt(nextScale, mid.x, mid.y);
                return;
            }

            if (
                e.touches.length === 1 &&
                panTouchRef.current &&
                scaleRef.current > 1.02
            ) {
                e.preventDefault();
                const t = e.touches[0];
                const start = panTouchRef.current;
                const pan = clampPan(scaleRef.current, {
                    x: start.pan.x + (t.clientX - start.x),
                    y: start.pan.y + (t.clientY - start.y),
                });
                paint(scaleRef.current, pan);
            }
        };

        const onTouchEnd = (e) => {
            if (e.touches.length < 2) {
                pinchRef.current = null;
            }
            if (e.touches.length === 0) {
                panTouchRef.current = null;
                if (scaleRef.current <= 1.02) {
                    paint(1, { x: 0, y: 0 });
                }
            }

            // Double-tap toggle zoom (single finger only).
            if (e.changedTouches.length === 1 && e.touches.length === 0) {
                const now = Date.now();
                const tapGap = now - lastTapRef.current;
                lastTapRef.current = now;
                if (tapGap > 0 && tapGap < 280) {
                    const t = e.changedTouches[0];
                    if (scaleRef.current > 1.05) {
                        paint(1, { x: 0, y: 0 });
                    } else {
                        zoomAt(2.4, t.clientX, t.clientY);
                    }
                    lastTapRef.current = 0;
                }
            }
        };

        frame.addEventListener('touchstart', onTouchStart, { passive: false });
        frame.addEventListener('touchmove', onTouchMove, { passive: false });
        frame.addEventListener('touchend', onTouchEnd, { passive: false });
        frame.addEventListener('touchcancel', onTouchEnd, { passive: false });

        return () => {
            frame.removeEventListener('touchstart', onTouchStart);
            frame.removeEventListener('touchmove', onTouchMove);
            frame.removeEventListener('touchend', onTouchEnd);
            frame.removeEventListener('touchcancel', onTouchEnd);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [src]);

    return (
        <div
            ref={frameRef}
            className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden"
        >
            <img
                ref={imgRef}
                src={src}
                alt={alt}
                className="max-h-[100dvh] max-w-[100vw] min-w-0 select-none object-contain will-change-transform"
                style={{
                    transformOrigin: 'center center',
                    transform: 'translate3d(0px, 0px, 0) scale(1)',
                }}
                draggable={false}
                loading={loading}
            />
        </div>
    );
}

/**
 * Full-viewport photo viewer. Images are centered; prev/next sit outside the
 * snap scroller so desktop clicks cannot fight scroll-into-view. Chrome sits
 * as overlays. Smooth snap-scroll between photos (swipe, arrows, keyboard).
 * Pinch-zoom stays on the active slide and does not shove the carousel sideways.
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
    const zoomedRef = useRef(false);
    const [zoomed, setZoomed] = useState(false);
    indexRef.current = safeIndex;

    const itemsSignature = useMemo(
        () => items.map((slide) => slide?.src || '').join('\0'),
        [items],
    );

    const goTo = (nextIndex, { smooth = true } = {}) => {
        if (!hasNav || zoomedRef.current) return;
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
        if (!el || !hasNav || zoomedRef.current) return;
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
            left: indexRef.current * (el.clientWidth || 0),
            behavior: 'auto',
        });
        const t = window.setTimeout(() => {
            ignoreScrollRef.current = false;
        }, 40);
        return () => window.clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsSignature]);

    // Block horizontal carousel drift while pinching or zoomed.
    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return undefined;

        const lockIfMultiTouch = (e) => {
            if (e.touches.length > 1 || zoomedRef.current) {
                e.preventDefault();
            }
        };

        el.addEventListener('touchmove', lockIfMultiTouch, { passive: false });
        return () => {
            el.removeEventListener('touchmove', lockIfMultiTouch);
        };
    }, []);

    const onScroll = () => {
        if (ignoreScrollRef.current || zoomedRef.current) return;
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

    const handleZoomChange = (isZoomed) => {
        zoomedRef.current = isZoomed;
        setZoomed(isZoomed);
        const el = scrollerRef.current;
        if (!el) return;
        if (isZoomed) {
            // Freeze carousel position under the active slide.
            ignoreScrollRef.current = true;
            el.scrollTo({
                left: indexRef.current * el.clientWidth,
                behavior: 'auto',
            });
        } else {
            window.setTimeout(() => {
                ignoreScrollRef.current = false;
            }, 40);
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
                className={`absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                    zoomed ? 'overflow-x-hidden touch-none' : ''
                }`}
                style={{
                    WebkitOverflowScrolling: zoomed ? 'auto' : 'touch',
                    scrollBehavior: zoomed ? 'auto' : 'smooth',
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
                    const isActive = slideIndex === safeIndex;
                    return (
                        <div
                            key={`${slide.src}-${slideIndex}`}
                            className="relative flex h-full w-full min-w-full shrink-0 snap-center snap-always items-center justify-center"
                            onClick={(e) => {
                                if (e.target === e.currentTarget && !zoomed) {
                                    onClose?.();
                                }
                            }}
                        >
                            <ZoomableImage
                                src={slide.src}
                                alt={
                                    slide.alt ||
                                    slide.label ||
                                    slideHeading
                                }
                                active={isActive}
                                loading={
                                    Math.abs(slideIndex - safeIndex) <= 1
                                        ? 'eager'
                                        : 'lazy'
                                }
                                onZoomChange={
                                    isActive ? handleZoomChange : undefined
                                }
                            />
                        </div>
                    );
                })}
            </div>

            {hasNav && !zoomed ? (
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

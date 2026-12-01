import { createPortal } from 'react-dom';
import { useEffect, useId, useRef } from 'react';
import CloseButton from '@/Components/site/CloseButton';
import MediaNavButton from '@/Components/site/MediaNavButton';

const SWIPE_DISTANCE = 52;
const SWIPE_VELOCITY = 0.32;

/**
 * Full-viewport photo viewer. Image fills the screen; chrome sits as overlays.
 * Supports arrow buttons, keyboard, and swipe / drag between photos.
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
    const swipeRef = useRef({
        active: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        startTime: 0,
        dx: 0,
        dy: 0,
        locked: null,
    });
    const suppressClickRef = useRef(false);
    const stageRef = useRef(null);

    const goPrev = () => {
        if (!hasNav) return;
        onIndexChange?.((safeIndex - 1 + items.length) % items.length);
    };

    const goNext = () => {
        if (!hasNav) return;
        onIndexChange?.((safeIndex + 1) % items.length);
    };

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
                onIndexChange?.(
                    (safeIndex - 1 + items.length) % items.length,
                );
            } else if (e.key === 'ArrowRight' && hasNav) {
                e.preventDefault();
                onIndexChange?.((safeIndex + 1) % items.length);
            }
        };

        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [item, hasNav, items.length, onClose, onIndexChange, safeIndex]);

    const resetSwipeTransform = () => {
        const stage = stageRef.current;
        if (!stage) return;
        stage.style.transition = 'transform 180ms ease-out';
        stage.style.transform = 'translate3d(0,0,0)';
    };

    const onPointerDown = (e) => {
        if (!hasNav) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        swipeRef.current = {
            active: true,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startTime: Date.now(),
            dx: 0,
            dy: 0,
            locked: null,
        };
        const stage = stageRef.current;
        if (stage) {
            stage.style.transition = 'none';
            try {
                stage.setPointerCapture?.(e.pointerId);
            } catch {
                /* ignore */
            }
        }
    };

    const onPointerMove = (e) => {
        const swipe = swipeRef.current;
        if (!swipe.active || swipe.pointerId !== e.pointerId) return;

        swipe.dx = e.clientX - swipe.startX;
        swipe.dy = e.clientY - swipe.startY;

        if (swipe.locked == null) {
            const absX = Math.abs(swipe.dx);
            const absY = Math.abs(swipe.dy);
            if (absX < 8 && absY < 8) return;
            swipe.locked = absX >= absY ? 'x' : 'y';
        }

        if (swipe.locked !== 'x') return;

        e.preventDefault();
        const stage = stageRef.current;
        if (!stage) return;
        const dampened = swipe.dx * 0.35;
        stage.style.transform = `translate3d(${dampened}px,0,0)`;
    };

    const finishSwipe = (e) => {
        const swipe = swipeRef.current;
        if (!swipe.active || swipe.pointerId !== e.pointerId) return;
        swipe.active = false;

        const stage = stageRef.current;
        if (stage) {
            try {
                stage.releasePointerCapture?.(e.pointerId);
            } catch {
                /* ignore */
            }
        }

        const absX = Math.abs(swipe.dx);
        const absY = Math.abs(swipe.dy);
        const elapsed = Math.max(Date.now() - swipe.startTime, 1);
        const velocity = absX / elapsed;
        const isHorizontal =
            swipe.locked === 'x' || (swipe.locked == null && absX > absY);
        const shouldNavigate =
            isHorizontal &&
            (absX >= SWIPE_DISTANCE || velocity >= SWIPE_VELOCITY) &&
            absX > absY * 1.1;

        resetSwipeTransform();

        if (!shouldNavigate) return;

        suppressClickRef.current = true;
        if (swipe.dx < 0) {
            goNext();
        } else {
            goPrev();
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
            onClick={() => {
                if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                }
                onClose?.();
            }}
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
                        className="h-full w-full scale-125 object-cover blur-3xl brightness-75 saturate-125"
                        draggable={false}
                    />
                    <div className="absolute inset-0 bg-black/35" />
                </div>
            ) : null}

            <div
                ref={stageRef}
                className={`absolute inset-0 flex items-center justify-center ${
                    hasNav ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
                style={{ touchAction: hasNav ? 'none' : undefined }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={finishSwipe}
                onPointerCancel={finishSwipe}
            >
                <img
                    key={item.src}
                    src={item.src}
                    alt={item.alt || item.label || heading}
                    className="relative z-10 max-h-[100dvh] max-w-[100vw] select-none object-contain"
                    draggable={false}
                />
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
                        className="rounded-[2px] bg-white/10 ring-1 ring-white/20 hover:bg-white/20"
                    />
                </div>
            </div>

            {hasNav ? (
                <>
                    <MediaNavButton
                        direction="prev"
                        label="Previous photo"
                        onClick={(e) => {
                            e.stopPropagation();
                            goPrev();
                        }}
                        className="absolute left-3 top-1/2 z-20 -translate-y-1/2 sm:left-5"
                    />
                    <MediaNavButton
                        direction="next"
                        label="Next photo"
                        onClick={(e) => {
                            e.stopPropagation();
                            goNext();
                        }}
                        className="absolute right-3 top-1/2 z-20 -translate-y-1/2 sm:right-5"
                    />
                </>
            ) : null}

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

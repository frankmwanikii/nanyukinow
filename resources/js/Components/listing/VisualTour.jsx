import { Expand } from '@/Components/site/LucideCompat';
import MediaNavButton from '@/Components/site/MediaNavButton';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import GalleryLightbox from './GalleryLightbox';
import DetailSection, { useDetailSectionTone } from './DetailSection';
import { normalizeGallerySpaces } from '@/data/listingDetails';

function flattenSpaces(spaces) {
    const flat = [];
    spaces.forEach((space, spaceIndex) => {
        space.images.forEach((src, imageIndex) => {
            flat.push({
                src,
                label: space.label,
                kind: space.kind,
                spaceIndex,
                imageIndex,
            });
        });
    });
    return flat;
}

function MosaicTile({
    src,
    alt,
    onClick,
    className = '',
    contain = false,
    children,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`group relative block w-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-mustard ${
                contain ? 'bg-olive-950' : ''
            } ${className}`}
            aria-label={alt}
        >
            {contain ? (
                <>
                    <img
                        src={src}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                        loading="lazy"
                    />
                    <img
                        src={src}
                        alt=""
                        className="relative z-[1] h-full w-full object-contain transition duration-500 group-hover:scale-[1.02]"
                        loading="lazy"
                    />
                </>
            ) : (
                <img
                    src={src}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                />
            )}
            <div className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/10" />
            {children}
        </button>
    );
}

/** Instagram-style pager dots; windows to 7 when a gallery is long. */
function mobileGalleryDots(count, activeIndex, maxDots = 7) {
    if (count <= 1) return [];

    let start = 0;
    let end = count;
    if (count > maxDots) {
        start = Math.max(
            0,
            Math.min(
                activeIndex - Math.floor(maxDots / 2),
                count - maxDots,
            ),
        );
        end = start + maxDots;
    }

    const dots = [];
    for (let index = start; index < end; index += 1) {
        const offset = index - start;
        dots.push({
            index,
            active: index === activeIndex,
            edge:
                count > maxDots &&
                ((offset === 0 && start > 0) ||
                    (offset === maxDots - 1 && end < count)),
        });
    }
    return dots;
}

function TabScrollChevron({ direction }) {
    const isLeft = direction === 'left';
    return (
        <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            aria-hidden="true"
        >
            <path
                d={isLeft ? 'M14.5 6.5 9 12l5.5 5.5' : 'M9.5 6.5 15 12l-5.5 5.5'}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function SpaceTabs({
    spaces,
    safeSpaceIndex,
    onSelect,
}) {
    const reduceMotion = useReducedMotion();
    const scrollerRef = useRef(null);
    const hideTimerRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [hintsVisible, setHintsVisible] = useState(false);

    const updateScrollHints = () => {
        const el = scrollerRef.current;
        if (!el) {
            return false;
        }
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
        }, 2200);
    };

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) {
            return undefined;
        }

        const onScroll = () => {
            updateScrollHints();
            revealHints();
        };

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
    }, [spaces]);

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) {
            return;
        }
        const active = el.querySelector('[data-space-tab="active"]');
        if (active && typeof active.scrollIntoView === 'function') {
            active.scrollIntoView({
                behavior: 'smooth',
                inline: 'nearest',
                block: 'nearest',
            });
        }
        revealHints();
    }, [safeSpaceIndex]);

    if (spaces.length <= 1) return null;

    const scrollBy = (direction) => {
        const el = scrollerRef.current;
        if (!el) {
            return;
        }
        el.scrollBy({
            left: direction * Math.min(220, el.clientWidth * 0.6),
            behavior: 'smooth',
        });
        revealHints();
    };

    const showLeft = hintsVisible && canScrollLeft;
    const showRight = hintsVisible && canScrollRight;

    return (
        <div className="relative mb-3" onPointerDown={revealHints}>
            <div
                ref={scrollerRef}
                className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {spaces.map((item, index) => {
                    const selected = index === safeSpaceIndex;
                    return (
                        <button
                            key={`${item.kind}-${item.label}`}
                            type="button"
                            data-space-tab={selected ? 'active' : undefined}
                            aria-current={selected ? 'true' : undefined}
                            onClick={() => onSelect(index)}
                            className={`nn-press relative shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm ${
                                selected
                                    ? 'text-earth-dusk'
                                    : 'text-olive-700 hover:text-earth-dusk'
                            }`}
                        >
                            {selected ? (
                                <motion.span
                                    layoutId="visual-tour-space-pill"
                                    className="absolute inset-0 rounded-full border border-olive-200 bg-olive-100"
                                    transition={
                                        reduceMotion
                                            ? { duration: 0 }
                                            : {
                                                  type: 'spring',
                                                  stiffness: 420,
                                                  damping: 32,
                                              }
                                    }
                                    aria-hidden
                                />
                            ) : null}
                            <span className="relative z-10 whitespace-nowrap">
                                {item.label}
                                {item.images.length > 1 ? (
                                    <span className="ml-1.5 font-medium text-olive-500">
                                        {item.images.length}
                                    </span>
                                ) : null}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div
                className={`pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center bg-gradient-to-r from-white via-white/90 to-transparent transition-opacity duration-200 dark:from-olive-950 dark:via-olive-950/90 ${
                    showLeft ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <button
                    type="button"
                    tabIndex={showLeft ? 0 : -1}
                    aria-label="Scroll room tabs left"
                    aria-hidden={!showLeft}
                    onClick={() => scrollBy(-1)}
                    className={`pointer-events-auto ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-olive-900/10 bg-white text-olive-800 shadow-sm transition hover:border-olive-900/25 hover:text-earth-dusk dark:border-olive-700 dark:bg-olive-900 dark:text-olive-100 ${
                        showLeft ? '' : 'pointer-events-none'
                    }`}
                >
                    <TabScrollChevron direction="left" />
                </button>
            </div>

            <div
                className={`pointer-events-none absolute inset-y-0 right-0 flex w-10 items-center justify-end bg-gradient-to-l from-white via-white/90 to-transparent transition-opacity duration-200 dark:from-olive-950 dark:via-olive-950/90 ${
                    showRight ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <button
                    type="button"
                    tabIndex={showRight ? 0 : -1}
                    aria-label="Scroll room tabs right"
                    aria-hidden={!showRight}
                    onClick={() => scrollBy(1)}
                    className={`pointer-events-auto mr-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-olive-900/10 bg-white text-olive-800 shadow-sm transition hover:border-olive-900/25 hover:text-earth-dusk dark:border-olive-700 dark:bg-olive-900 dark:text-olive-100 ${
                        showRight ? '' : 'pointer-events-none'
                    }`}
                >
                    <TabScrollChevron direction="right" />
                </button>
            </div>
        </div>
    );
}

/**
 * Mobile: Airbnb-style swipe hero + counter + Show all.
 * Desktop (sm+): existing mosaic grid.
 */
export default function VisualTour({
    gallery = [],
    title = 'Visual tour',
    hideTabs = false,
    containImages = false,
}) {
    const spaces = useMemo(() => {
        const normalized = normalizeGallerySpaces(gallery);
        if (!hideTabs || normalized.length <= 1) return normalized;

        const images = [];
        const seen = new Set();
        for (const space of normalized) {
            for (const src of space.images) {
                if (!src || seen.has(src)) continue;
                seen.add(src);
                images.push(src);
            }
        }
        if (!images.length) return [];
        return [
            {
                label: title || 'Gallery',
                kind: 'gallery',
                images,
                cover: images[0],
            },
        ];
    }, [gallery, hideTabs, title]);
    const flat = useMemo(() => flattenSpaces(spaces), [spaces]);

    const [spaceIndex, setSpaceIndex] = useState(0);
    const [lightbox, setLightbox] = useState(null);
    const [mobileIndex, setMobileIndex] = useState(0);
    const [mobileControlsVisible, setMobileControlsVisible] = useState(false);
    const scrollerRef = useRef(null);
    const mobileHideTimerRef = useRef(null);

    useEffect(() => {
        setSpaceIndex(0);
        setMobileIndex(0);
        setMobileControlsVisible(false);
    }, [gallery]);

    useEffect(() => {
        return () => {
            if (mobileHideTimerRef.current) {
                window.clearTimeout(mobileHideTimerRef.current);
            }
        };
    }, []);

    const safeSpaceIndex = Math.min(
        spaceIndex,
        Math.max(spaces.length - 1, 0),
    );
    const space = spaces[safeSpaceIndex];
    const images = space?.images || [];

    const mosaicSources = useMemo(() => {
        if (spaces.length <= 1) {
            return flat.map((item) => item.src);
        }
        return images;
    }, [spaces.length, flat, images]);

    useEffect(() => {
        setMobileIndex(0);
        const el = scrollerRef.current;
        if (el) {
            el.scrollLeft = 0;
        }
        if (mosaicSources.length > 1) {
            const boot = window.setTimeout(() => {
                setMobileControlsVisible(true);
                if (mobileHideTimerRef.current) {
                    window.clearTimeout(mobileHideTimerRef.current);
                }
                mobileHideTimerRef.current = window.setTimeout(() => {
                    setMobileControlsVisible(false);
                }, 2200);
            }, 80);
            return () => window.clearTimeout(boot);
        }
        return undefined;
    }, [safeSpaceIndex, mosaicSources]);

    const goSpace = (next) => {
        setSpaceIndex(next);
    };

    const openLightbox = (sIdx = safeSpaceIndex, iIdx = 0) => {
        const global = flat.findIndex(
            (item) => item.spaceIndex === sIdx && item.imageIndex === iIdx,
        );
        setLightbox(global >= 0 ? global : 0);
    };

    const openMosaicAt = (localIndex) => {
        if (spaces.length <= 1) {
            setLightbox(Math.min(localIndex, flat.length - 1));
            return;
        }
        openLightbox(safeSpaceIndex, localIndex);
    };

    useEffect(() => {
        if (lightbox == null || !flat[lightbox]) return;
        const item = flat[lightbox];
        setSpaceIndex(item.spaceIndex);
    }, [lightbox, flat]);

    const lightboxItems = useMemo(
        () =>
            flat.map((item) => ({
                src: item.src,
                label: item.label,
                alt: item.label,
            })),
        [flat],
    );

    const revealMobileControls = () => {
        if (mosaicSources.length <= 1) return;
        setMobileControlsVisible(true);
        if (mobileHideTimerRef.current) {
            window.clearTimeout(mobileHideTimerRef.current);
        }
        mobileHideTimerRef.current = window.setTimeout(() => {
            setMobileControlsVisible(false);
        }, 2200);
    };

    const onMobileScroll = () => {
        const el = scrollerRef.current;
        if (!el) return;
        const width = el.clientWidth;
        if (!width) return;
        const next = Math.round(el.scrollLeft / width);
        setMobileIndex(
            Math.min(Math.max(next, 0), Math.max(mosaicSources.length - 1, 0)),
        );
        revealMobileControls();
    };

    const goMobile = (nextIndex) => {
        const el = scrollerRef.current;
        if (!el) return;
        const clamped = Math.min(
            Math.max(nextIndex, 0),
            Math.max(mosaicSources.length - 1, 0),
        );
        el.scrollTo({
            left: clamped * el.clientWidth,
            behavior: 'smooth',
        });
        setMobileIndex(clamped);
        revealMobileControls();
    };

    if (!spaces.length || !mosaicSources.length) return null;

    const lightboxItem =
        lightbox != null ? flat[Math.min(lightbox, flat.length - 1)] : null;
    const lightboxSpaceCount = lightboxItem
        ? flat.filter((f) => f.spaceIndex === lightboxItem.spaceIndex).length
        : 0;
    const lightboxSpacePos = lightboxItem ? lightboxItem.imageIndex + 1 : 0;

    const primary = mosaicSources[0];
    const side = mosaicSources.slice(1, 5);
    const showSide = side.length > 0;
    const tone = useDetailSectionTone();
    const openSurface = tone === 'open';
    const mobileCount = mosaicSources.length;
    const safeMobileIndex = Math.min(mobileIndex, Math.max(mobileCount - 1, 0));

    return (
        <>
            <DetailSection id="gallery" title={title}>
                <SpaceTabs
                    spaces={spaces}
                    safeSpaceIndex={safeSpaceIndex}
                    onSelect={goSpace}
                />

                {/* Mobile: swipe hero */}
                <div className="sm:hidden">
                    <div
                        className="group/rail relative"
                        onPointerDown={revealMobileControls}
                    >
                        <div
                            ref={scrollerRef}
                            onScroll={onMobileScroll}
                            className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                                openSurface ? 'rounded-sm' : 'rounded-xl'
                            } ${containImages ? 'bg-olive-950' : 'bg-olive-100'}`}
                            style={{ WebkitOverflowScrolling: 'touch' }}
                        >
                            {mosaicSources.map((src, index) => (
                                <button
                                    key={`${src}-slide-${index}`}
                                    type="button"
                                    onClick={() => openMosaicAt(index)}
                                    className="relative aspect-[1/1] w-full min-w-full shrink-0 snap-center snap-always overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-mustard"
                                    aria-label={`Open photo ${index + 1} of ${mobileCount}`}
                                >
                                    {containImages ? (
                                        <>
                                            <img
                                                src={src}
                                                alt=""
                                                aria-hidden="true"
                                                className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                                                loading={
                                                    index === 0
                                                        ? 'eager'
                                                        : 'lazy'
                                                }
                                            />
                                            <img
                                                src={src}
                                                alt=""
                                                className="relative z-[1] h-full w-full object-contain"
                                                loading={
                                                    index === 0
                                                        ? 'eager'
                                                        : 'lazy'
                                                }
                                            />
                                        </>
                                    ) : (
                                        <img
                                            src={src}
                                            alt=""
                                            className="h-full w-full object-cover"
                                            loading={
                                                index === 0 ? 'eager' : 'lazy'
                                            }
                                        />
                                    )}
                                </button>
                            ))}
                        </div>

                        {mobileCount > 1 ? (
                            <>
                                <div
                                    className={`pointer-events-none absolute inset-y-0 left-0 z-[2] flex items-center pl-2 transition duration-200 ${
                                        mobileControlsVisible
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                    }`}
                                >
                                    <MediaNavButton
                                        direction="prev"
                                        label="Previous photo"
                                        disabled={safeMobileIndex <= 0}
                                        className="pointer-events-auto"
                                        onClick={() =>
                                            goMobile(safeMobileIndex - 1)
                                        }
                                    />
                                </div>
                                <div
                                    className={`pointer-events-none absolute inset-y-0 right-0 z-[2] flex items-center pr-2 transition duration-200 ${
                                        mobileControlsVisible
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                    }`}
                                >
                                    <MediaNavButton
                                        direction="next"
                                        label="Next photo"
                                        disabled={
                                            safeMobileIndex >= mobileCount - 1
                                        }
                                        className="pointer-events-auto"
                                        onClick={() =>
                                            goMobile(safeMobileIndex + 1)
                                        }
                                    />
                                </div>
                                <div
                                    className="pointer-events-none absolute inset-x-0 bottom-3 z-[2] flex items-center justify-center gap-1.5"
                                    aria-hidden="true"
                                >
                                    {mobileGalleryDots(
                                        mobileCount,
                                        safeMobileIndex,
                                    ).map((dot) => (
                                        <span
                                            key={`gallery-dot-${dot.index}`}
                                            className={`rounded-full shadow-sm transition ${
                                                dot.edge
                                                    ? 'h-1 w-1'
                                                    : 'h-1.5 w-1.5'
                                            } ${
                                                dot.active
                                                    ? 'bg-white'
                                                    : 'bg-white/55'
                                            }`}
                                        />
                                    ))}
                                </div>
                            </>
                        ) : null}
                    </div>

                    {mobileCount > 1 ? (
                        <div className="mt-3 flex items-center justify-between gap-3">
                            <p className="text-sm font-medium tabular-nums text-olive-600">
                                {safeMobileIndex + 1} / {mobileCount}
                            </p>
                            <button
                                type="button"
                                onClick={() => openMosaicAt(safeMobileIndex)}
                                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-olive-900 underline decoration-olive-300 underline-offset-4 transition hover:decoration-mustard"
                            >
                                <Expand className="h-3.5 w-3.5" />
                                Show all {flat.length} photos
                            </button>
                        </div>
                    ) : (
                        <div className="mt-3">
                            <button
                                type="button"
                                onClick={() => openMosaicAt(0)}
                                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-olive-900 underline decoration-olive-300 underline-offset-4 transition hover:decoration-mustard"
                            >
                                <Expand className="h-3.5 w-3.5" />
                                View full size
                            </button>
                        </div>
                    )}
                </div>

                {/* Desktop: mosaic */}
                <div className="hidden sm:block">
                    <div
                        className={`min-w-0 overflow-hidden ${
                            openSurface ? 'rounded-sm' : 'rounded-xl'
                        } ${
                            showSide
                                ? 'grid h-[280px] gap-1.5 sm:h-[320px] sm:grid-cols-4 sm:grid-rows-2 sm:gap-2 lg:h-[380px]'
                                : 'w-full'
                        }`}
                    >
                        <MosaicTile
                            src={primary}
                            alt={`Open ${space.label} gallery`}
                            onClick={() => openMosaicAt(0)}
                            contain={containImages}
                            className={
                                showSide
                                    ? 'col-span-1 row-span-1 h-full min-h-0 sm:col-span-2 sm:row-span-2'
                                    : containImages
                                      ? 'mx-auto aspect-[3/4] max-h-[70vh] max-w-md sm:max-w-lg'
                                      : 'aspect-[16/10] min-h-[200px]'
                            }
                        >
                            {!showSide ? (
                                <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-[2px] bg-white/95 px-3.5 py-2 text-xs font-bold text-olive-900 shadow-soft">
                                    <Expand className="h-3.5 w-3.5" />
                                    View full size
                                </span>
                            ) : null}
                        </MosaicTile>

                        {showSide
                            ? side.map((src, index) => {
                                  const isLast = index === side.length - 1;
                                  return (
                                      <MosaicTile
                                          key={`${src}-${index}`}
                                          src={src}
                                          alt={`Open photo ${index + 2}`}
                                          onClick={() =>
                                              openMosaicAt(index + 1)
                                          }
                                          contain={containImages}
                                          className={`h-full min-h-0 w-full ${
                                              side.length === 1
                                                  ? 'sm:col-span-2 sm:row-span-2'
                                                  : side.length === 2
                                                    ? 'sm:col-span-2'
                                                    : side.length === 3 &&
                                                        index === 2
                                                      ? 'sm:col-span-2'
                                                      : ''
                                          }`}
                                      >
                                          {isLast ? (
                                              <span className="absolute inset-0 flex items-end justify-end bg-gradient-to-t from-earth-dusk/50 via-transparent to-transparent p-3">
                                                  <span className="inline-flex items-center gap-1.5 rounded-[2px] bg-white px-3 py-2 text-xs font-bold text-olive-900 shadow-soft">
                                                      <Expand className="h-3.5 w-3.5" />
                                                      Show all {flat.length}
                                                  </span>
                                              </span>
                                          ) : null}
                                      </MosaicTile>
                                  );
                              })
                            : null}
                    </div>

                    {showSide ? (
                        <div className="mt-3">
                            <button
                                type="button"
                                onClick={() => openMosaicAt(0)}
                                className="text-sm font-semibold text-olive-900 underline decoration-olive-300 underline-offset-4 transition hover:decoration-mustard"
                            >
                                Browse all {flat.length} photos
                            </button>
                        </div>
                    ) : null}
                </div>
            </DetailSection>

            {lightboxItem ? (
                <GalleryLightbox
                    items={lightboxItems}
                    index={lightbox}
                    onClose={() => setLightbox(null)}
                    onIndexChange={setLightbox}
                    title={lightboxItem.label}
                    meta={
                        spaces.length > 1
                            ? `Photo ${lightboxSpacePos} of ${lightboxSpaceCount} · ${lightbox + 1}/${flat.length}`
                            : `${lightbox + 1} / ${flat.length}`
                    }
                />
            ) : null}
        </>
    );
}

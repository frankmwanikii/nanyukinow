import MediaNavButton from '@/Components/site/MediaNavButton';
import { useRef, useState } from 'react';

function Photo({ photo, title, index }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <p className="grid h-full place-items-center px-4 text-center text-sm text-olive-100">
                This photo is unavailable.
            </p>
        );
    }

    return (
        <img
            src={photo.src}
            alt={photo.label ? `${title}, ${photo.label}` : `${title}, photo ${index + 1}`}
            className="h-full w-full select-none object-contain"
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
        />
    );
}

export default function NyukiPhotoGallery({ photos, title, id }) {
    const [active, setActive] = useState(0);
    const railRef = useRef(null);
    const hasMultiple = photos.length > 1;
    const caption = photos[active]?.label;

    const move = (step) => {
        const rail = railRef.current;
        if (!rail?.clientWidth) {
            return;
        }
        const currentIndex = Math.round(rail.scrollLeft / rail.clientWidth);
        const nextIndex = Math.min(Math.max(currentIndex + step, 0), photos.length - 1);
        rail.scrollTo({ left: nextIndex * rail.clientWidth });
    };

    return (
        <section id={id} aria-roledescription="carousel" aria-label={`Photos of ${title}`} className="px-1.5">
            <div
                ref={railRef}
                tabIndex={hasMultiple ? 0 : undefined}
                aria-label={hasMultiple ? 'Swipe or use the arrow keys to browse photos' : undefined}
                onKeyDown={(event) => {
                    if (!hasMultiple || !['ArrowLeft', 'ArrowRight'].includes(event.key)) {
                        return;
                    }
                    event.preventDefault();
                    move(event.key === 'ArrowLeft' ? -1 : 1);
                }}
                onScroll={(event) => {
                    const rail = event.currentTarget;
                    if (rail.clientWidth) {
                        setActive(Math.min(photos.length - 1, Math.max(0, Math.round(rail.scrollLeft / rail.clientWidth))));
                    }
                }}
                className="flex aspect-[4/3] max-h-80 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-xl bg-olive-950 [-ms-overflow-style:none] [scrollbar-width:none] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600 motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
            >
                {photos.map((photo, index) => (
                    <div
                        key={photo.src}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${index + 1} of ${photos.length}`}
                        aria-hidden={index !== active}
                        className="w-full shrink-0 snap-start snap-always"
                    >
                        <Photo photo={photo} title={title} index={index} />
                    </div>
                ))}
            </div>

            {(caption || hasMultiple) && (
                <div className="flex min-w-0 items-center justify-between gap-2 px-2 py-2">
                    <div aria-live="polite" aria-atomic="true" className="min-w-0">
                        {caption && <p className="text-sm font-semibold leading-tight text-olive-900 [overflow-wrap:anywhere]">{caption}</p>}
                        {hasMultiple && <p className="text-xs text-olive-600">Photo {active + 1} of {photos.length}</p>}
                    </div>
                    {hasMultiple && (
                        <div className="flex shrink-0 gap-2">
                            <MediaNavButton
                                direction="prev"
                                label="Previous photo"
                                disabled={active === 0}
                                onClick={() => move(-1)}
                                className="!h-10 !w-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
                            />
                            <MediaNavButton
                                label="Next photo"
                                disabled={active === photos.length - 1}
                                onClick={() => move(1)}
                                className="!h-10 !w-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
                            />
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

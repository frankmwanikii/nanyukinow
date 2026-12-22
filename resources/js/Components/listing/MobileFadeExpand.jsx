import { useEffect, useId, useRef, useState } from 'react';
import { useDetailSectionTone } from './DetailSection';

/**
 * Clamp tall content with bottom fade + View more / View less.
 * Expand and collapse use the same max-height slide as product See more.
 * By default mobile-only (desktop shows full). Pass mobileOnly={false}
 * to clamp on every breakpoint when content overflows.
 */
export default function MobileFadeExpand({
    children,
    maxHeight = 480,
    moreLabel = 'View more',
    lessLabel = 'View less',
    className = '',
    mobileOnly = true,
}) {
    const tone = useDetailSectionTone();
    const contentId = useId();
    const contentRef = useRef(null);
    const [expanded, setExpanded] = useState(false);
    const [needsClamp, setNeedsClamp] = useState(false);
    const [fullHeight, setFullHeight] = useState(0);

    useEffect(() => {
        const el = contentRef.current;
        if (!el || typeof window === 'undefined') {
            return undefined;
        }

        const measure = () => {
            if (mobileOnly) {
                const isMobile = window.matchMedia('(max-width: 639px)').matches;
                if (!isMobile) {
                    setNeedsClamp(false);
                    setExpanded(false);
                    setFullHeight(el.scrollHeight);
                    return;
                }
            }

            const natural = el.scrollHeight;
            // Only clamp when content is clearly overflowing the limit.
            const tall = natural > maxHeight + 48;
            setFullHeight(natural);
            setNeedsClamp(tall);
            if (!tall) {
                setExpanded(false);
            }
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        window.addEventListener('resize', measure);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [children, maxHeight, mobileOnly]);

    const clamped = needsClamp && !expanded;
    const fadeFrom =
        tone === 'open' || tone === 'rail'
            ? 'from-white'
            : 'from-earth-sand';
    const height = needsClamp
        ? expanded
            ? Math.max(fullHeight, maxHeight) + 8
            : maxHeight
        : undefined;

    return (
        <div className={className}>
            <div className="relative">
                <div
                    id={contentId}
                    className={
                        needsClamp
                            ? 'overflow-hidden transition-[max-height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                            : undefined
                    }
                    style={height != null ? { maxHeight: height } : undefined}
                >
                    <div ref={contentRef}>{children}</div>
                </div>
                {clamped ? (
                    <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t ${fadeFrom} to-transparent${
                            mobileOnly ? ' sm:hidden' : ''
                        }`}
                    />
                ) : null}
            </div>
            {needsClamp ? (
                <button
                    type="button"
                    className={`nn-press relative z-[1] mt-3 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-olive-900/20 bg-white px-4 py-2 text-sm font-semibold text-olive-900 hover:border-olive-900/40 hover:bg-olive-50 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-100 dark:hover:bg-olive-900${
                        mobileOnly ? ' sm:hidden' : ''
                    }`}
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    onClick={() => setExpanded((value) => !value)}
                >
                    {expanded ? lessLabel : moreLabel}
                    <svg
                        viewBox="0 0 24 24"
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            expanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                    >
                        <path
                            d="M8 10l4 4 4-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </button>
            ) : null}
        </div>
    );
}

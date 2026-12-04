import { Link } from '@inertiajs/react';

/**
 * Brand mark + wordmark.
 * - layout="image": full lockup PNG (nav default)
 * - layout="horizontal": mark beside title, vertically centered
 */
export default function Logo({
    variant = 'nav',
    tone = 'onDark',
    layout = 'image',
    className = '',
    showTagline = true,
}) {
    const isHero = variant === 'hero';
    const onLight = tone === 'onLight';
    const isHorizontal = layout === 'horizontal';

    if (isHorizontal) {
        const markSrc = onLight
            ? '/images/logo-mark-on-light.png'
            : '/images/logo-mark.png';
        const titleClass = onLight
            ? 'text-olive-950'
            : 'text-white';
        const taglineClass = onLight
            ? 'text-olive-500'
            : 'text-white/60';

        return (
            <Link
                href="/"
                className={`group inline-flex items-center gap-3 no-underline sm:gap-3.5 ${className}`}
                aria-label="Nanyuki Now home"
            >
                <img
                    src={markSrc}
                    alt=""
                    width={480}
                    height={310}
                    decoding="async"
                    className="h-12 w-auto shrink-0 object-contain sm:h-14"
                />
                <span className="min-w-0 text-left leading-none">
                    <span
                        className={`block font-display text-[1.35rem] font-semibold tracking-tight sm:text-[1.55rem] ${titleClass}`}
                    >
                        Nanyuki Now
                    </span>
                    {showTagline ? (
                        <span
                            className={`mt-1.5 block text-[0.65rem] font-medium uppercase tracking-[0.18em] sm:text-[0.7rem] ${taglineClass}`}
                        >
                            Your city, right now.
                        </span>
                    ) : null}
                </span>
            </Link>
        );
    }

    const src = onLight ? '/images/logo-on-light.png' : '/images/logo.png';

    return (
        <Link
            href="/"
            className={`group inline-flex items-center no-underline ${className}`}
            aria-label="Nanyuki Now home"
        >
            <img
                src={src}
                alt="Nanyuki Now. Your city right now"
                className={`w-auto object-contain ${
                    isHero
                        ? 'h-28 drop-shadow-lg sm:h-40 md:h-48'
                        : onLight
                          ? 'h-36 w-auto max-w-[14rem] sm:h-44 sm:max-w-[17rem]'
                          : 'h-12 sm:h-14'
                }`}
                width={onLight ? 1024 : 969}
                height={onLight ? 1024 : 542}
                decoding="async"
            />
        </Link>
    );
}

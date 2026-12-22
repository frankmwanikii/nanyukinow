/**
 * Small circular prev/next control for media carousels and lightboxes.
 * White face, clear earth-dusk ring, thin chevron. Parents handle show/hide.
 */
export default function MediaNavButton({
    direction = 'next',
    label,
    onClick,
    onMouseDown,
    className = '',
    disabled = false,
}) {
    const isPrev = direction === 'prev';

    return (
        <button
            type="button"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            onMouseDown={(e) => {
                // Prevent focus scroll-into-view inside overflow/snap parents.
                e.preventDefault();
                onMouseDown?.(e);
            }}
            className={`nn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-earth-dusk bg-white text-earth-dusk shadow-[0_1px_2px_rgba(28,23,18,0.12)] hover:bg-olive-50 hover:text-olive-950 disabled:pointer-events-none disabled:border-olive-900/25 disabled:text-olive-900/35 disabled:opacity-100 ${className}`}
        >
            <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path
                    d={
                        isPrev
                            ? 'M14.5 6.5 9 12l5.5 5.5'
                            : 'M9.5 6.5 15 12l-5.5 5.5'
                    }
                />
            </svg>
        </button>
    );
}

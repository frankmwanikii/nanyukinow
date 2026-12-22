/**
 * Home listing sections: horizontal peek scroll on phone, grid from sm up.
 * Card width ~78vw (max 20rem) leaves ~22vw peek of the next card (~40–80px at typical phone widths).
 */
const RAIL_CLASS =
    'flex gap-4 overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden';

const ITEM_CLASS =
    'w-[min(78vw,20rem)] shrink-0 sm:w-auto sm:min-w-0';

export function HomeListingRailItem({ children, className = '' }) {
    return (
        <div className={`${ITEM_CLASS} min-w-0 ${className}`.trim()}>
            {children}
        </div>
    );
}

export default function HomeListingRail({ children, className = '' }) {
    return (
        <div className={`${RAIL_CLASS} ${className}`.trim()}>{children}</div>
    );
}

export function HomeListingRailSkeleton({ light = false, count = 3 }) {
    const tone = light ? 'bg-white/10' : 'bg-olive-900/10';

    return (
        <div className={RAIL_CLASS} aria-hidden="true">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={`${ITEM_CLASS} overflow-hidden rounded-xl ${tone} animate-pulse`}
                >
                    <div className="aspect-[4/3]" />
                    <div className="h-14" />
                </div>
            ))}
        </div>
    );
}
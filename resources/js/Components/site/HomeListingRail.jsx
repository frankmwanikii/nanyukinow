/**
 * Home listing sections: full-width stack on phone, grid from sm up.
 */
const RAIL_CLASS =
    'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4';

const ITEM_CLASS = 'min-w-0';

export function HomeListingRailItem({ children, className = '' }) {
    return (
        <div className={`${ITEM_CLASS} ${className}`.trim()}>{children}</div>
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

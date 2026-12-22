import { useEffect, useState } from 'react';
import { CheckCircleMark } from '@/Components/site/Mark';
import { resolveAmenityItem } from '@/utils/amenityIcons';
import DetailSection, { useDetailSectionTone } from './DetailSection';

const PREVIEW_COUNT = 8;
const MOBILE_PREVIEW_COUNT = 10;

function useIsPhone() {
    const [isPhone, setIsPhone] = useState(() =>
        typeof window === 'undefined'
            ? true
            : window.matchMedia('(max-width: 639px)').matches,
    );

    useEffect(() => {
        const media = window.matchMedia('(max-width: 639px)');
        const sync = () => setIsPhone(media.matches);
        sync();
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
    }, []);

    return isPhone;
}

export function amenitiesSectionTitle(categoryKey) {
    if (categoryKey === 'thingsToDo') {
        return 'Facilities and amenities';
    }
    if (categoryKey === 'properties') {
        return 'Features';
    }
    if (categoryKey === 'stay') {
        return 'Property amenities';
    }
    return 'Amenities';
}

function AmenityRow({ item }) {
    return (
        <li className="flex items-center gap-3 text-sm font-medium text-olive-800">
            <CheckCircleMark className="h-[1.15rem] w-[1.15rem] shrink-0 text-olive-700" />
            <span className="min-w-0 leading-snug">{item.name}</span>
        </li>
    );
}

function AmenitiesToggle({ expanded, onToggle }) {
    return (
        <button
            type="button"
            className="nn-press relative z-[1] mt-3 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-olive-900/20 bg-white px-4 py-2 text-sm font-semibold text-olive-900 hover:border-olive-900/40 hover:bg-olive-50 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-100 dark:hover:bg-olive-900 sm:hidden"
            aria-expanded={expanded}
            onClick={onToggle}
        >
            {expanded ? 'View less' : 'View more'}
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
    );
}

export default function AmenitiesGrid({
    amenities = [],
    title = 'Amenities',
    categoryKey = null,
}) {
    const tone = useDetailSectionTone();
    const openSurface = tone === 'open';
    const isPhone = useIsPhone();
    const [expanded, setExpanded] = useState(false);
    const sectionTitle = title || amenitiesSectionTitle(categoryKey);
    const isStay = categoryKey === 'stay' || sectionTitle === 'Property amenities';

    const items = (amenities || [])
        .map((entry) => resolveAmenityItem(entry))
        .filter(Boolean);

    if (!items.length) return null;

    if (openSurface) {
        const canPreview =
            isPhone && items.length > MOBILE_PREVIEW_COUNT;
        const visible =
            canPreview && !expanded
                ? items.slice(0, MOBILE_PREVIEW_COUNT)
                : items;

        return (
            <DetailSection title={sectionTitle}>
                <ul className="grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
                    {visible.map((item) => (
                        <AmenityRow key={item.slug || item.name} item={item} />
                    ))}
                </ul>
                {canPreview ? (
                    <AmenitiesToggle
                        expanded={expanded}
                        onToggle={() => setExpanded((value) => !value)}
                    />
                ) : null}
            </DetailSection>
        );
    }

    const visible = expanded ? items : items.slice(0, PREVIEW_COUNT);
    const hasMore = items.length > PREVIEW_COUNT;

    return (
        <DetailSection title={sectionTitle}>
            <ul className="grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
                {visible.map((item) => (
                    <AmenityRow key={item.slug || item.name} item={item} />
                ))}
            </ul>
            {hasMore ? (
                <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="mt-4 text-sm font-semibold text-olive-900 underline decoration-olive-300 underline-offset-4 transition hover:decoration-mustard"
                >
                    {expanded
                        ? 'Show fewer'
                        : isStay
                          ? `Show all ${items.length} property amenities`
                          : `Show all ${items.length} amenities`}
                </button>
            ) : null}
        </DetailSection>
    );
}

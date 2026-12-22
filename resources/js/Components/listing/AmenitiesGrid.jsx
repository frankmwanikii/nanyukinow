import { useState } from 'react';
import { CheckCircleMark } from '@/Components/site/Mark';
import { resolveAmenityItem } from '@/utils/amenityIcons';
import DetailSection, { useDetailSectionTone } from './DetailSection';
import MobileFadeExpand from './MobileFadeExpand';

const PREVIEW_COUNT = 8;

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

export default function AmenitiesGrid({
    amenities = [],
    title = 'Amenities',
    categoryKey = null,
}) {
    const tone = useDetailSectionTone();
    const openSurface = tone === 'open';
    const [expanded, setExpanded] = useState(false);
    const sectionTitle = title || amenitiesSectionTitle(categoryKey);
    const isStay = categoryKey === 'stay' || sectionTitle === 'Property amenities';

    const items = (amenities || [])
        .map((entry) => resolveAmenityItem(entry))
        .filter(Boolean);

    if (!items.length) return null;

    if (openSurface) {
        return (
            <DetailSection title={sectionTitle}>
                <MobileFadeExpand maxHeight={400}>
                    <ul className="grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
                        {items.map((item) => (
                            <AmenityRow key={item.slug || item.name} item={item} />
                        ))}
                    </ul>
                </MobileFadeExpand>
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

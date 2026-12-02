import DetailSection from './DetailSection';
import { formatGigWhenLabel } from '@/utils/eatDrinkDetails';
import { formatTime12 } from '@/utils/time12';

function scheduleLabel(row) {
    return formatGigWhenLabel(row) || (typeof row?.label === 'string' ? row.label : '');
}

function scheduleTime(row) {
    if (!row?.value) return null;
    return formatTime12(row.value) || String(row.value).trim() || null;
}

export default function EventSchedule({
    items = [],
    title = 'Day plan',
}) {
    const rows = Array.isArray(items)
        ? items.filter((i) => scheduleLabel(i) || i?.value)
        : [];
    if (!rows.length) return null;

    return (
        <DetailSection title={title}>
            <ul className="divide-y divide-olive-100">
                {rows.map((row, index) => {
                    const when = scheduleLabel(row);
                    const time = scheduleTime(row);
                    return (
                        <li
                            key={`${when}-${row.value || ''}-${index}`}
                            className="flex items-center justify-between gap-3 py-2.5 text-sm"
                        >
                            <span className="min-w-0 font-medium text-olive-800">
                                {when || '—'}
                            </span>
                            {time ? (
                                <span className="shrink-0 text-right tabular-nums text-olive-600">
                                    {time}
                                </span>
                            ) : null}
                        </li>
                    );
                })}
            </ul>
        </DetailSection>
    );
}

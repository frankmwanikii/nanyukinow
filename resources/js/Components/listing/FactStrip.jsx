import DetailSection from './DetailSection';
import MobileFadeExpand from './MobileFadeExpand';
import { iconForFactLabel } from './FactIcons';

const SNAPSHOT_LABELS = new Set([
    'Guests',
    'Rooms',
    'Bedrooms',
    'Beds',
    'Baths',
]);

/** Stay overview: split mixed facts into titled sections. */
const STAY_FACT_SECTIONS = [
    {
        title: 'Rooms and sleeping',
        labels: [
            'Guests',
            'Rooms',
            'Bedrooms',
            'Beds',
            'Baths',
            'Room types',
        ],
    },
    {
        title: 'Arrival and board',
        labels: ['Check-in', 'Check-out', 'Board'],
    },
    {
        title: 'Rates',
        labels: ['Per night', 'From', 'Price range'],
    },
    {
        title: 'Booking and policies',
        labels: ['Booking', 'Cancellation'],
    },
];

/** Only numeric capacity like 2, 2-4, 3.5 belongs in the snapshot strip. */
function isCapacitySnapshotValue(value) {
    const text = String(value ?? '')
        .trim()
        .replace(/\u2013|\u2014/g, '-');
    if (!text) return false;
    return /^\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?$/.test(text);
}

function displayLabel(label, lodging) {
    if (lodging && String(label).trim().toLowerCase() === 'from') {
        return 'Per night';
    }
    return label;
}

function displayValue(fact, lodging) {
    let value = fact?.value;
    const label = String(fact?.label || '')
        .trim()
        .toLowerCase();
    if (
        lodging &&
        (label === 'from' || label === 'per night') &&
        typeof value === 'string'
    ) {
        value = value.replace(/^from\s+/i, '');
    }
    return value;
}

function factValues(value) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item || '').trim()).filter(Boolean);
    }
    return [];
}

function FactValueList({ values }) {
    return (
        <ul className="grid grid-cols-1 gap-x-10 gap-y-2 sm:grid-cols-2 sm:gap-y-2.5">
            {values.map((item) => (
                <li key={item} className="flex min-w-0 gap-2.5">
                    <span
                        className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-olive-500"
                        aria-hidden
                    />
                    <span className="min-w-0 font-medium leading-relaxed text-earth-dusk dark:text-olive-50">
                        {item}
                    </span>
                </li>
            ))}
        </ul>
    );
}

function isWhatsAppHref(href) {
    return /wa\.me\//i.test(String(href || ''));
}

function isBookingFact(fact) {
    const label = String(fact?.label || '')
        .trim()
        .toLowerCase();
    return (label === 'booking' || label === 'book') && Boolean(fact?.href);
}

function WhatsAppMark({ className = 'h-4 w-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            aria-hidden="true"
            fill="currentColor"
        >
            <path d="M12.04 2.01A9.94 9.94 0 0 0 2.1 11.95c0 1.75.46 3.46 1.33 4.97L2 22l5.24-1.37a9.93 9.93 0 0 0 4.8 1.23h.01a9.94 9.94 0 0 0 9.94-9.94 9.9 9.9 0 0 0-2.92-7.07 9.9 9.9 0 0 0-7.03-2.84Zm5.82 14.2c-.25.7-1.45 1.28-2.02 1.36-.52.07-1.18.1-1.9-.12-.44-.13-.99-.29-1.71-.57-3.01-1.3-4.97-4.33-5.12-4.53-.15-.2-1.22-1.62-1.22-3.09 0-1.47.77-2.19 1.04-2.49.27-.3.59-.37.79-.37h.57c.18 0 .42-.07.66.5.25.59.84 2.05.91 2.2.08.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.75 1.23 1.61 2 .99.99 1.84 1.3 2.14 1.45.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.34.08.13.08.74-.17 1.44Z" />
        </svg>
    );
}

function ExternalMark({ className = 'h-4 w-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            aria-hidden="true"
            fill="none"
        >
            <path
                d="M7 17 17 7M9 7h8v8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function bookingCtaLabel(fact) {
    const whatsapp = isWhatsAppHref(fact.href);
    const raw = String(displayValue(fact, false) || '').trim();
    if (whatsapp) {
        if (!raw || /^whatsapp$/i.test(raw) || /^book online$/i.test(raw)) {
            return 'Book on WhatsApp';
        }
        return raw;
    }
    if (!raw || /^whatsapp$/i.test(raw)) {
        return 'Book online';
    }
    return raw;
}

function BookingCta({ fact }) {
    const whatsapp = isWhatsAppHref(fact.href);
    const label = bookingCtaLabel(fact);

    return (
        <a
            href={fact.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full max-w-sm items-center justify-center gap-2 rounded-sm bg-mustard px-5 py-2.5 text-sm font-bold text-olive-950 shadow-soft transition hover:bg-olive-900 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-mustard focus-visible:ring-offset-2 sm:w-auto"
        >
            {whatsapp ? (
                <WhatsAppMark className="h-4 w-4 shrink-0" />
            ) : (
                <ExternalMark className="h-4 w-4 shrink-0" />
            )}
            <span>{label}</span>
        </a>
    );
}

function FactValue({ fact, lodging = false }) {
    const value = displayValue(fact, lodging);
    const values = factValues(value);

    if (values.length) {
        return <FactValueList values={values} />;
    }

    if (isBookingFact(fact)) {
        return <BookingCta fact={fact} />;
    }

    if (fact.href) {
        const whatsapp = isWhatsAppHref(fact.href);
        return (
            <a
                href={fact.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-olive-900/20 bg-olive-50 px-3.5 py-2 text-sm font-semibold text-olive-900 transition hover:border-olive-900/40 hover:bg-olive-100 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-50 dark:hover:bg-olive-900"
            >
                {whatsapp ? (
                    <WhatsAppMark className="h-4 w-4 shrink-0" />
                ) : (
                    <ExternalMark className="h-4 w-4 shrink-0" />
                )}
                <span>{value}</span>
            </a>
        );
    }

    return value;
}

function FactMark({ label }) {
    const Icon = iconForFactLabel(label);
    return <Icon className="h-6 w-6" />;
}

function SnapshotStrip({ items, lodging }) {
    if (!items.length) return null;

    return (
        <ul className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4 sm:gap-x-10">
            {items.map((fact) => {
                const label = displayLabel(fact.label, lodging);
                return (
                    <li
                        key={fact.label}
                        className="flex min-w-0 items-start gap-3.5 text-olive-900 dark:text-olive-50"
                    >
                        <span className="mt-0.5 text-olive-700 dark:text-olive-200">
                            <FactMark label={label} />
                        </span>
                        <span className="min-w-0">
                            <span className="block text-base font-semibold tracking-tight text-earth-dusk dark:text-olive-50">
                                <FactValue fact={fact} lodging={lodging} />
                            </span>
                            <span className="mt-1 block text-sm text-olive-600 dark:text-olive-300">
                                {label.toLowerCase()}
                            </span>
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

function FactTile({ fact, lodging = false }) {
    const label = displayLabel(fact.label, lodging);
    const isList = factValues(displayValue(fact, lodging)).length > 0;
    const booking = isBookingFact(fact);

    if (booking) {
        return (
            <div className="min-w-0">
                <dt className="text-sm text-olive-600 dark:text-olive-300">
                    {label}
                </dt>
                <dd className="mt-2.5">
                    <BookingCta fact={fact} />
                </dd>
            </div>
        );
    }

    return (
        <div
            className={`flex min-w-0 gap-4 ${isList ? 'sm:col-span-2' : ''}`}
        >
            <span className="mt-1 text-olive-700 dark:text-olive-200">
                <FactMark label={label} />
            </span>
            <div className="min-w-0 flex-1">
                <dt className="text-sm text-olive-600 dark:text-olive-300">
                    {label}
                </dt>
                <dd
                    className={`mt-1.5 text-[0.95rem] leading-relaxed sm:text-base ${
                        isList
                            ? ''
                            : 'font-medium text-earth-dusk dark:text-olive-50'
                    }`}
                >
                    <FactValue fact={fact} lodging={lodging} />
                </dd>
            </div>
        </div>
    );
}

function DetailGrid({ items, lodging }) {
    if (!items.length) return null;

    return (
        <dl className="grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2 sm:gap-y-9">
            {items.map((fact) => (
                <FactTile key={fact.label} fact={fact} lodging={lodging} />
            ))}
        </dl>
    );
}

function GlanceGrid({ items }) {
    return (
        <dl className="grid grid-cols-1 gap-x-12 gap-y-7 sm:grid-cols-2 sm:gap-y-8">
            {items.map((fact) => (
                <FactTile key={fact.label} fact={fact} />
            ))}
        </dl>
    );
}

function groupStayFacts(items) {
    const byLabel = new Map(items.map((fact) => [fact.label, fact]));
    const used = new Set();

    const sections = STAY_FACT_SECTIONS.map(({ title, labels }) => {
        const sectionItems = labels
            .map((label) => byLabel.get(label))
            .filter(Boolean);
        sectionItems.forEach((fact) => used.add(fact.label));
        return { title, items: sectionItems };
    }).filter((section) => section.items.length > 0);

    const rest = items.filter((fact) => !used.has(fact.label));
    if (rest.length) {
        sections.push({ title: 'More details', items: rest });
    }

    return sections;
}

function StayFactSections({ facts }) {
    const items = Array.isArray(facts)
        ? facts.filter((f) => f?.label && f.label !== 'Charges')
        : [];
    if (!items.length) return null;

    const sections = groupStayFacts(items);
    if (!sections.length) return null;

    return (
        <>
            {sections.map((section) => (
                <DetailSection key={section.title} title={section.title}>
                    <MobileFadeExpand maxHeight={420}>
                        <DetailGrid items={section.items} lodging />
                    </MobileFadeExpand>
                </DetailSection>
            ))}
        </>
    );
}

export default function FactStrip({
    facts = [],
    title = 'The essentials',
    layout = 'glance',
}) {
    if (layout === 'stay') {
        return <StayFactSections facts={facts} />;
    }

    const items = Array.isArray(facts)
        ? facts.filter((f) => f?.label && f.label !== 'Charges')
        : [];
    if (!items.length) return null;

    const lodging = layout === 'lodging';

    const snapshot = lodging
        ? items.filter(
              (f) =>
                  SNAPSHOT_LABELS.has(f.label) &&
                  isCapacitySnapshotValue(f.value),
          )
        : [];
    const snapshotKeys = new Set(snapshot.map((f) => f.label));
    const details = lodging
        ? items.filter((f) => !snapshotKeys.has(f.label))
        : items;

    return (
        <DetailSection title={title}>
            {lodging ? (
                <div className="space-y-9 sm:space-y-11">
                    {snapshot.length ? (
                        <>
                            <SnapshotStrip items={snapshot} lodging />
                            {details.length ? (
                                <div
                                    className="border-t border-olive-900/10"
                                    aria-hidden="true"
                                />
                            ) : null}
                        </>
                    ) : null}
                    <DetailGrid items={details} lodging />
                </div>
            ) : (
                <GlanceGrid items={details} />
            )}
        </DetailSection>
    );
}

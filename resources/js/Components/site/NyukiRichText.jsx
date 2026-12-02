import { listingHref } from '@/data/listings';
import { Link } from '@inertiajs/react';

function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function listingIndex(listings = []) {
    return (Array.isArray(listings) ? listings : [])
        .filter((listing) => listing?.title && (listing.slug || listing.href))
        .map((listing) => ({
            title: String(listing.title),
            href: listing.href || listingHref(listing),
            slug: listing.slug,
        }))
        .sort((a, b) => b.title.length - a.title.length);
}

/**
 * Inline renderer: listing links, bold, underline, italic.
 */
function renderInline(text, listings, keyPrefix = 'i') {
    const source = String(text || '');
    if (!source) {
        return null;
    }

    const named = listingIndex(listings);
    const byTitle = new Map(
        named.map((item) => [item.title.toLowerCase(), item]),
    );

    const listingPattern =
        named.length > 0
            ? named.map((item) => escapeRegExp(item.title)).join('|')
            : null;

    const pattern = new RegExp(
        [
            listingPattern ? `(${listingPattern})` : null,
            '(\\*\\*(.+?)\\*\\*)',
            '(__(.+?)__)',
            '(\\*(.+?)\\*)',
        ]
            .filter(Boolean)
            .join('|'),
        'gi',
    );

    const nodes = [];
    let last = 0;
    let match;
    let n = 0;

    while ((match = pattern.exec(source)) !== null) {
        if (match.index > last) {
            nodes.push(
                <span key={`${keyPrefix}-t-${n++}`}>
                    {source.slice(last, match.index)}
                </span>,
            );
        }

        const full = match[0];
        const listingHit = byTitle.get(full.toLowerCase());

        if (listingHit) {
            nodes.push(
                <Link
                    key={`${keyPrefix}-l-${listingHit.slug || n}-${n++}`}
                    href={listingHit.href}
                    prefetch
                    className="font-semibold text-olive-950 underline decoration-olive-400 underline-offset-[3px] transition hover:decoration-olive-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
                >
                    {full}
                </Link>,
            );
        } else if (full.startsWith('**') && full.endsWith('**')) {
            const inner = full.slice(2, -2);
            nodes.push(
                <strong
                    key={`${keyPrefix}-b-${n++}`}
                    className="font-semibold text-olive-950"
                >
                    {renderInline(inner, listings, `${keyPrefix}-b${n}`)}
                </strong>,
            );
        } else if (full.startsWith('__') && full.endsWith('__')) {
            const inner = full.slice(2, -2);
            nodes.push(
                <span
                    key={`${keyPrefix}-u-${n++}`}
                    className="underline decoration-olive-400 underline-offset-[3px]"
                >
                    {renderInline(inner, listings, `${keyPrefix}-u${n}`)}
                </span>,
            );
        } else if (full.startsWith('*') && full.endsWith('*')) {
            const inner = full.slice(1, -1);
            nodes.push(
                <em key={`${keyPrefix}-e-${n++}`} className="italic">
                    {renderInline(inner, listings, `${keyPrefix}-e${n}`)}
                </em>,
            );
        } else {
            nodes.push(<span key={`${keyPrefix}-x-${n++}`}>{full}</span>);
        }

        last = match.index + full.length;
    }

    if (last < source.length) {
        nodes.push(
            <span key={`${keyPrefix}-end`}>{source.slice(last)}</span>,
        );
    }

    return nodes;
}

function isBulletLine(line) {
    return /^\s*[-*•]\s+/.test(line);
}

function isNumberedLine(line) {
    return /^\s*\d+[.)]\s+/.test(line);
}

function stripBullet(line) {
    return line.replace(/^\s*[-*•]\s+/, '');
}

function stripNumber(line) {
    return line.replace(/^\s*\d+[.)]\s+/, '');
}

function isHeadingLine(line) {
    const label = line.trim();
    return /^#{1,6}\s+\S/.test(label) ||
        (label.length <= 72 && /:(?:\*\*|__)?$/.test(label)) ||
        (/^__.+__$/.test(label) && label.length <= 72);
}

/**
 * Render Nyuki assistant markdown: paragraphs, bullets, bold, underline, italic.
 */
export default function NyukiRichText({ text, listings = [] }) {
    const source = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!source) {
        return null;
    }

    const lines = source.split('\n');
    const blocks = [];
    let i = 0;
    let blockKey = 0;

    while (i < lines.length) {
        const line = lines[i];

        if (line.trim() === '') {
            i += 1;
            continue;
        }

        if (isBulletLine(line)) {
            const items = [];
            while (i < lines.length && isBulletLine(lines[i])) {
                items.push(stripBullet(lines[i]));
                i += 1;
            }
            blocks.push(
                <ul
                    key={`ul-${blockKey++}`}
                    className="list-disc space-y-2.5 pl-5 marker:text-olive-500"
                >
                    {items.map((item, idx) => (
                        <li key={`li-${idx}`} className="pl-0.5">
                            {renderInline(item, listings, `ul-${blockKey}-${idx}`)}
                        </li>
                    ))}
                </ul>,
            );
            continue;
        }

        if (isNumberedLine(line)) {
            const items = [];
            while (i < lines.length && isNumberedLine(lines[i])) {
                items.push(stripNumber(lines[i]));
                i += 1;
            }
            blocks.push(
                <ol
                    key={`ol-${blockKey++}`}
                    start={Number(line.match(/^\s*(\d+)/)[1])}
                    className="list-decimal space-y-2.5 pl-5 marker:font-semibold marker:text-olive-600"
                >
                    {items.map((item, idx) => (
                        <li key={`oi-${idx}`} className="pl-0.5">
                            {renderInline(item, listings, `ol-${blockKey}-${idx}`)}
                        </li>
                    ))}
                </ol>,
            );
            continue;
        }

        if (isHeadingLine(line)) {
            const label = line.trim()
                .replace(/^#{1,6}\s+/, '')
                .replace(/^__(.+?)__(:?)$/, '$1$2');

            blocks.push(
                <h2
                    key={`h-${blockKey++}`}
                    className="border-l-2 border-mustard pl-2.5 text-[1.05em] font-bold leading-snug text-olive-950"
                >
                    {renderInline(label, listings, `h-${blockKey}`)}
                </h2>,
            );
            i += 1;
            continue;
        }

        const paragraph = [];
        while (
            i < lines.length &&
            lines[i].trim() !== '' &&
            !isBulletLine(lines[i]) &&
            !isNumberedLine(lines[i]) &&
            !isHeadingLine(lines[i])
        ) {
            paragraph.push(lines[i]);
            i += 1;
        }

        const joined = paragraph.join(' ').replace(/\s+/g, ' ').trim();
        blocks.push(
            <p key={`p-${blockKey++}`}>
                {renderInline(joined, listings, `p-${blockKey}`)}
            </p>,
        );
    }

    return <div className="flex flex-col gap-3.5 leading-relaxed">{blocks}</div>;
}

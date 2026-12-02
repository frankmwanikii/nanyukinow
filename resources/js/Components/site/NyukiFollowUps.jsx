import { ForwardMark } from '@/Components/site/Mark';
import { Link } from '@inertiajs/react';

/**
 * Follow-up chips + optional Explore CTA after an assistant reply.
 */
export default function NyukiFollowUps({
    followUps = [],
    exploreCta = null,
    onAsk,
}) {
    const chips = Array.isArray(followUps)
        ? followUps.filter((item) => item?.label).slice(0, 2)
        : [];
    const hasCta = Boolean(exploreCta?.href && exploreCta?.label);

    if (chips.length === 0 && !hasCta) {
        return null;
    }

    return (
        <div className="flex min-w-0 flex-col gap-2 border-t border-olive-200/70 pt-3">
            {chips.length > 0 ? (
                <ul aria-label="Follow-up questions" className="flex flex-wrap gap-2">
                    {chips.map((item) => (
                        <li key={item.label}>
                            <button
                                type="button"
                                onClick={() => onAsk?.(item.label)}
                                className="flex min-h-10 items-center gap-2 rounded-xl border border-olive-200 bg-white px-3 py-2 text-left text-sm font-medium text-olive-800 transition hover:border-olive-400 hover:bg-olive-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600"
                            >
                                <ForwardMark className="h-3.5 w-3.5 shrink-0 text-olive-500" />
                                <span className="min-w-0 flex-1">{item.label}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : null}

            {hasCta ? (
                <Link
                    href={exploreCta.href}
                    prefetch
                    className="inline-flex min-h-10 w-fit items-center gap-1.5 text-sm font-semibold text-olive-900 underline decoration-olive-900/25 underline-offset-2 transition hover:decoration-olive-900"
                >
                    {exploreCta.label}
                    <ForwardMark className="h-3.5 w-3.5" />
                </Link>
            ) : null}
        </div>
    );
}

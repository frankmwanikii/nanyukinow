import { NyukiMark } from '@/Components/site/Mark';
import NyukiBusyPeek from '@/Components/site/NyukiBusyPeek';
import NyukiFollowUps from '@/Components/site/NyukiFollowUps';
import NyukiListingCard from '@/Components/site/NyukiListingCard';
import NyukiRichText from '@/Components/site/NyukiRichText';
import NyukiThinkingStatus from '@/Components/site/NyukiThinkingStatus';

export default function NyukiMessageBubble({
    role,
    body,
    citations = [],
    followUps = [],
    exploreCta = null,
    lookup = null,
    pending = false,
    error = false,
    errorKind = null,
    compact = false,
    showSuggestions = false,
    onAsk,
}) {
    if (role === 'user') {
        return (
            <div className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-olive-900 px-4 py-2.5 text-sm leading-relaxed text-white sm:max-w-[75%]">
                <span className="sr-only">You</span>
                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{body}</p>
            </div>
        );
    }

    const cards = Array.isArray(citations) ? citations.slice(0, 4) : [];
    const showPhotos = lookup === 'photos';
    let reply = <NyukiRichText text={body} listings={citations} />;

    if (pending) {
        reply = <NyukiThinkingStatus />;
    } else if (error) {
        reply = errorKind === 'busy'
            ? <NyukiBusyPeek message={body} />
            : <p className="whitespace-pre-wrap">{body}</p>;
    }

    return (
        <div className="min-w-0">
            <div className="mb-2.5 flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-mustard/25 text-olive-900">
                    <NyukiMark className="h-5 w-5" />
                </span>
                <p className="text-sm font-bold text-olive-950">Nyuki AI</p>
            </div>

            <div className={`flex min-w-0 flex-col gap-4 ${compact ? '' : 'sm:pl-[2.625rem]'}`}>
                <div className={`max-w-[65ch] text-earth-dusk [overflow-wrap:anywhere] ${compact ? 'text-sm' : 'text-[15px] sm:text-base'} ${error ? 'rounded-xl border border-olive-200 bg-white p-3' : ''}`}>
                    {reply}
                </div>

                {cards.length > 0 && (
                    <ul
                        aria-label="Related listings"
                        className={`grid min-w-0 grid-cols-1 gap-2 ${compact || showPhotos ? '' : 'sm:grid-cols-2'}`}
                    >
                        {cards.map((listing) => (
                            <li key={listing.id || listing.slug} className="min-w-0">
                                <NyukiListingCard listing={listing} showPhotos={showPhotos} />
                            </li>
                        ))}
                    </ul>
                )}

                {showSuggestions && !pending && !error && (
                    <NyukiFollowUps followUps={followUps} exploreCta={exploreCta} onAsk={onAsk} />
                )}
            </div>
        </div>
    );
}

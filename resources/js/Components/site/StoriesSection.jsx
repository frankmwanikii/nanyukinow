import { Link } from '@inertiajs/react';
import Reveal from '@/Components/site/Reveal';
import StoryCard from '@/Components/site/StoryCard';
import { ForwardMark } from '@/Components/site/Mark';

export default function StoriesSection({ stories = [] }) {
    const items = stories.slice(0, 6);

    if (!items.length) {
        return null;
    }

    const [lead, ...rest] = items;

    return (
        <section
            id="stories"
            className="relative z-10 bg-earth-sand py-14 sm:py-20"
        >
            <div className="mx-auto max-w-site px-4 sm:px-6">
                <Reveal>
                    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <h2 className="font-display text-3xl font-semibold tracking-tight text-earth-dusk sm:text-4xl">
                                Latest stories
                            </h2>
                            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-olive-700 sm:text-base">
                                Guides and local tips from around Nanyuki.
                            </p>
                        </div>
                        <Link
                            href="/stories"
                            className="mb-0.5 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-mustard px-5 py-2.5 text-sm font-bold text-olive-950 shadow-sm transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard sm:mb-1"
                        >
                            All stories
                            <ForwardMark className="h-4 w-4" />
                        </Link>
                    </header>
                </Reveal>

                <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.9fr)] lg:items-stretch lg:gap-8">
                    <StoryCard
                        article={lead}
                        variant="overlay"
                        featured
                        className="min-h-[22rem] lg:min-h-full"
                    />

                    {rest.length > 0 ? (
                        <div
                            className="flex min-w-0 flex-col gap-4 rounded-2xl border border-olive-200/80 bg-white p-4 sm:p-5"
                            aria-label="More latest stories"
                        >
                            {rest.map((article) => (
                                <StoryCard
                                    key={article.id}
                                    article={article}
                                    variant="compact"
                                />
                            ))}
                        </div>
                    ) : null}
                </div>
            </div>
        </section>
    );
}

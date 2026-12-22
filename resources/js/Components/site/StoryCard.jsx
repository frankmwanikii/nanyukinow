import { Link } from '@inertiajs/react';
import { formatArticleDate } from '@/utils/formatArticleDate';

function storyHref(article) {
    return `/stories/${article.slug}`;
}

function StoryImage({ article, className = '' }) {
    if (article.image) {
        return (
            <img
                src={article.image}
                alt=""
                className={`h-full w-full object-cover ${className}`}
                loading="lazy"
            />
        );
    }

    return <span className={`block h-full w-full bg-earth-bark ${className}`} />;
}

function StoryDate({ value, className = '' }) {
    if (!value) {
        return null;
    }

    return <span className={className}>{formatArticleDate(value)}</span>;
}

export default function StoryCard({
    article,
    className = '',
    compact = false,
    variant = 'card',
    featured = false,
}) {
    const resolvedVariant = compact ? 'compact' : variant;

    if (resolvedVariant === 'overlay') {
        return (
            <Link
                href={storyHref(article)}
                className={`group relative isolate flex h-full min-w-0 overflow-hidden rounded-2xl bg-earth-dusk focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard ${
                    featured
                        ? 'min-h-[20rem] sm:min-h-[26rem] lg:min-h-[28rem]'
                        : 'min-h-[15.5rem] sm:min-h-[16.5rem]'
                } ${className}`}
            >
                <span className="absolute inset-0">
                    <StoryImage
                        article={article}
                        className="motion-safe:transition motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:scale-[1.04]"
                    />
                </span>
                <span className="absolute inset-0 bg-gradient-to-t from-earth-dusk via-earth-dusk/55 to-earth-dusk/10" />
                <span
                    className={`relative mt-auto flex min-w-0 flex-col p-4 sm:p-6 ${
                        featured ? 'lg:p-8' : ''
                    }`}
                >
                    {article.category ? (
                        <span className="inline-flex w-fit rounded-full bg-mustard px-2.5 py-1 text-xs font-semibold text-olive-950">
                            {article.category}
                        </span>
                    ) : null}
                    <span
                        className={`mt-3 line-clamp-3 font-display font-semibold leading-tight tracking-tight text-white ${
                            featured
                                ? 'text-2xl sm:text-4xl lg:text-[2.6rem]'
                                : 'text-xl sm:text-2xl'
                        }`}
                    >
                        {article.title}
                    </span>
                    {featured && (article.excerpt || article.subtitle) ? (
                        <span className="mt-3 line-clamp-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
                            {article.excerpt || article.subtitle}
                        </span>
                    ) : null}
                    <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-white/70">
                        <span>{article.author || 'Nanyuki Now'}</span>
                        <StoryDate value={article.publishedAt} />
                    </span>
                </span>
            </Link>
        );
    }

    if (resolvedVariant === 'row') {
        return (
            <Link
                href={storyHref(article)}
                className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-olive-200/80 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-700 sm:flex-row ${className}`}
            >
                <span className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-earth-bark sm:aspect-auto sm:h-48 sm:w-52 md:h-52 md:w-64 lg:w-72">
                    <StoryImage
                        article={article}
                        className="absolute inset-0 motion-safe:transition motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                    />
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-5 lg:p-6">
                    {article.category ? (
                        <span className="text-sm font-medium text-olive-600">
                            {article.category}
                        </span>
                    ) : null}
                    <span className="mt-1 font-display text-lg font-semibold leading-snug tracking-tight text-earth-dusk group-hover:underline sm:text-xl lg:text-2xl">
                        {article.title}
                    </span>
                    {(article.excerpt || article.subtitle) && (
                        <span className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-earth-dusk/80">
                            {article.excerpt || article.subtitle}
                        </span>
                    )}
                    <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-olive-500">
                        <span>{article.author || 'Nanyuki Now'}</span>
                        <StoryDate value={article.publishedAt} />
                    </span>
                </span>
            </Link>
        );
    }

    if (resolvedVariant === 'compact') {
        return (
            <Link
                href={storyHref(article)}
                className={`group flex min-h-11 min-w-0 gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard ${className}`}
            >
                <span className="h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-earth-bark">
                    <StoryImage article={article} />
                </span>
                <span className="min-w-0 self-center">
                    {article.category ? (
                        <span className="block text-xs font-medium text-olive-600">
                            {article.category}
                        </span>
                    ) : null}
                    <span className="mt-0.5 line-clamp-2 block font-display text-sm font-semibold leading-snug text-earth-dusk group-hover:underline sm:text-[15px]">
                        {article.title}
                    </span>
                    <StoryDate
                        value={article.publishedAt}
                        className="mt-1 block text-xs text-olive-500"
                    />
                </span>
            </Link>
        );
    }

    return (
        <Link
            href={storyHref(article)}
            className={`nn-lift group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-olive-200/90 bg-white hover:border-olive-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-700 ${className}`}
            data-category={article.categorySlug || article.category || ''}
            data-views={article.views ?? 0}
            data-date={article.publishedAt || ''}
            data-featured={article.isFeatured ? '1' : '0'}
        >
            <span className="relative block h-44 overflow-hidden bg-earth-bark sm:h-48">
                <StoryImage
                    article={article}
                    className="motion-safe:transition motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:scale-[1.04]"
                />
            </span>
            <span className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                {article.category ? (
                    <span className="text-sm font-medium text-olive-600">
                        {article.category}
                    </span>
                ) : null}
                <span
                    className={`font-display text-base font-semibold leading-snug tracking-tight text-earth-dusk transition group-hover:underline sm:text-lg ${
                        article.category ? 'mt-1.5' : ''
                    }`}
                >
                    {article.title}
                </span>
                {(article.excerpt || article.subtitle) && (
                    <span className="mt-2 line-clamp-3 flex-1 text-[15px] leading-relaxed text-earth-dusk/80">
                        {article.excerpt || article.subtitle}
                    </span>
                )}
                <span className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-olive-500">
                    <span>{article.author || 'Nanyuki Now'}</span>
                    <StoryDate value={article.publishedAt} />
                </span>
            </span>
        </Link>
    );
}

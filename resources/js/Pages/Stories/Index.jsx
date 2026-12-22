import { router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import SiteLayout from '@/Layouts/SiteLayout';
import StoryCard from '@/Components/site/StoryCard';
import {
    BackMark,
    FiltersMark,
    ForwardMark,
    SearchMark,
} from '@/Components/site/Mark';
import { filterArticles } from '@/utils/filterArticles';

const PAGE_SIZE = 10;
const MAGAZINE_LEAD_COUNT = 4;

const SORTS = [
    { key: 'latest', label: 'Latest' },
    { key: 'most-viewed', label: 'Most viewed' },
    { key: 'trending', label: 'Trending' },
    { key: 'oldest', label: 'Oldest' },
    { key: 'a-z', label: 'A to Z' },
];

export default function StoriesIndex({
    articles = [],
    categories = [],
    category: initialCategory = null,
    q: initialQ = '',
    popular = [],
    page = null,
}) {
    const [category, setCategory] = useState(initialCategory || 'all');
    const [q, setQ] = useState(initialQ || '');
    const [sort, setSort] = useState('latest');
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [pageNum, setPage] = useState(1);
    const content = page?.content || {};

    const filtered = useMemo(
        () =>
            filterArticles(articles, {
                category: category === 'all' ? null : category,
                q,
                sort,
            }),
        [articles, category, q, sort],
    );

    const magazineMode =
        category === 'all' &&
        !q.trim() &&
        sort === 'latest' &&
        filtered.length > 0;

    const listItems = magazineMode
        ? filtered.slice(MAGAZINE_LEAD_COUNT)
        : filtered;

    const totalPages = Math.max(1, Math.ceil(listItems.length / PAGE_SIZE) || 1);
    const safePage = Math.min(pageNum, totalPages);
    const showMagazine = magazineMode && safePage === 1;
    const lead = showMagazine ? filtered[0] : null;
    const highlights = showMagazine
        ? filtered.slice(1, MAGAZINE_LEAD_COUNT)
        : [];

    const pageItems = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return listItems.slice(start, start + PAGE_SIZE);
    }, [listItems, safePage]);

    useEffect(() => {
        setPage(1);
    }, [category, q, sort]);

    useEffect(() => {
        setCategory(initialCategory || 'all');
    }, [initialCategory]);

    useEffect(() => {
        setQ(initialQ || '');
    }, [initialQ]);

    const sync = (nextCategory, nextQ) => {
        const params = {};
        if (nextCategory && nextCategory !== 'all') {
            params.category = nextCategory;
        }
        if (nextQ?.trim()) {
            params.q = nextQ.trim();
        }
        router.get(route('stories.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const clearFilters = () => {
        setSort('latest');
        setQ('');
        setCategory('all');
        sync('all', '');
    };

    const activeLabel =
        category === 'all'
            ? 'All stories'
            : categories.find((c) => c.slug === category || c.name === category)
                  ?.name || category;

    const from =
        listItems.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const to = Math.min(listItems.length, safePage * PAGE_SIZE);
    const popularItems = popular.length > 0 ? popular : articles.slice(0, 5);

    return (
        <SiteLayout
            title={page?.meta_title || 'Stories'}
            description={page?.meta_description || undefined}
            solidNav
        >
            <header className="bg-earth-sand pt-24 sm:pt-28">
                <div className="mx-auto max-w-site px-4 pb-6 sm:px-6 sm:pb-8">
                    <h1 className="max-w-3xl font-display text-3xl font-semibold tracking-tight text-earth-dusk sm:text-4xl md:text-[2.75rem] md:leading-tight">
                        {content.headline || 'Nanyuki Stories'}
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-olive-700 sm:text-base">
                        {content.subtext ||
                            'Guides, weather wisdom, and local tips from around Nanyuki.'}
                    </p>
                </div>
            </header>

            <section className="bg-olive-50 pb-12 pt-5 sm:pb-16 sm:pt-6">
                <div className="mx-auto max-w-site px-4 sm:px-6">
                    {lead ? (
                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(16rem,0.9fr)] lg:items-stretch lg:gap-5">
                            <StoryCard
                                article={lead}
                                variant="overlay"
                                featured
                            />
                            {highlights.length > 0 ? (
                                <div className="grid gap-4 md:grid-cols-3 lg:h-full lg:grid-cols-1 lg:grid-rows-3">
                                    {highlights.map((article) => (
                                        <StoryCard
                                            key={article.id}
                                            article={article}
                                            variant="overlay"
                                            className="lg:min-h-0"
                                        />
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ) : null}

                    <nav
                        className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden ${
                            lead ? 'mt-6' : ''
                        }`}
                        aria-label="Filter by category"
                    >
                        <CategoryChip
                            label="All stories"
                            active={category === 'all'}
                            onClick={() => {
                                setCategory('all');
                                sync('all', q);
                            }}
                        />
                        {categories.map((cat) => (
                            <CategoryChip
                                key={cat.slug || cat.id}
                                label={cat.name}
                                active={
                                    category === cat.slug ||
                                    category === cat.name
                                }
                                onClick={() => {
                                    setCategory(cat.slug);
                                    sync(cat.slug, q);
                                }}
                            />
                        ))}
                    </nav>

                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <label className="relative block min-w-0 flex-1">
                            <SearchMark className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-olive-400" />
                            <input
                                value={q}
                                onChange={(e) => {
                                    setQ(e.target.value);
                                    sync(category, e.target.value);
                                }}
                                placeholder="Search stories"
                                aria-label="Search stories"
                                className="min-h-11 w-full rounded-full border border-olive-200 bg-white py-2.5 pl-10 pr-4 text-sm text-earth-dusk placeholder:text-olive-400 focus:border-olive-400 focus:outline-none focus:ring-1 focus:ring-olive-400"
                            />
                        </label>
                        <button
                            type="button"
                            onClick={() => setFiltersOpen((open) => !open)}
                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-olive-200 bg-white px-4 text-sm font-medium text-olive-800 transition hover:border-olive-300 hover:bg-earth-sand"
                            aria-expanded={filtersOpen}
                        >
                            <FiltersMark className="h-4 w-4" />
                            {filtersOpen ? 'Hide sort' : 'Sort'}
                        </button>
                    </div>

                    {filtersOpen ? (
                        <div className="mt-3 rounded-2xl border border-olive-200/80 bg-white p-4 sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="font-display text-base font-semibold text-earth-dusk">
                                    Sort by
                                </p>
                                <button
                                    type="button"
                                    className="min-h-11 text-sm font-medium text-olive-600 underline-offset-2 hover:underline"
                                    onClick={clearFilters}
                                >
                                    Reset
                                </button>
                            </div>
                            <div
                                className="mt-3 flex flex-wrap gap-2"
                                role="group"
                                aria-label="Sort stories"
                            >
                                {SORTS.map((item) => {
                                    const active = sort === item.key;
                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            onClick={() => setSort(item.key)}
                                            className={`min-h-11 rounded-full px-4 text-sm font-medium transition ${
                                                active
                                                    ? 'bg-olive-800 text-white'
                                                    : 'border border-olive-200 bg-earth-sand text-olive-800 hover:border-olive-300 hover:bg-white'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : null}

                    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:items-start lg:gap-10">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-olive-200 pb-4">
                                <h2 className="font-display text-2xl font-semibold text-earth-dusk">
                                    {showMagazine ? 'More stories' : activeLabel}
                                </h2>
                                <p className="text-sm text-olive-600">
                                    {filtered.length === 0
                                        ? '0 stories'
                                        : showMagazine
                                          ? `${filtered.length} ${
                                                filtered.length === 1
                                                    ? 'story'
                                                    : 'stories'
                                            }`
                                          : `${from}–${to} of ${listItems.length} ${
                                                listItems.length === 1
                                                    ? 'story'
                                                    : 'stories'
                                            }`}
                                </p>
                            </div>

                            {filtered.length === 0 ? (
                                <div className="mt-6 rounded-2xl border border-olive-200/80 bg-white px-5 py-14 text-center">
                                    <p className="font-display text-lg text-earth-dusk">
                                        No stories match that filter.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="mt-3 min-h-11 text-sm font-medium text-olive-700 underline-offset-2 hover:underline"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            ) : pageItems.length === 0 ? (
                                lead ? null : (
                                    <p className="mt-6 text-sm text-olive-600">
                                        No more stories to show.
                                    </p>
                                )
                            ) : (
                                <div className="mt-6 flex flex-col gap-4">
                                    {pageItems.map((article) => (
                                        <StoryCard
                                            key={article.id}
                                            article={article}
                                            variant="row"
                                        />
                                    ))}
                                </div>
                            )}

                            {totalPages > 1 ? (
                                <nav
                                    className="mt-10 flex flex-wrap items-center justify-center gap-2"
                                    aria-label="Stories pagination"
                                >
                                    <button
                                        type="button"
                                        disabled={safePage <= 1}
                                        onClick={() =>
                                            setPage((current) =>
                                                Math.max(1, current - 1),
                                            )
                                        }
                                        className="inline-flex min-h-11 items-center gap-1 rounded-full border border-olive-200 bg-white px-4 text-sm font-medium text-olive-800 transition hover:bg-earth-sand disabled:opacity-40"
                                    >
                                        <BackMark className="h-4 w-4" />
                                        Prev
                                    </button>
                                    <p className="px-2 text-sm text-olive-600 sm:hidden">
                                        {safePage} of {totalPages}
                                    </p>
                                    <div className="hidden items-center gap-2 sm:flex">
                                        {Array.from(
                                            { length: totalPages },
                                            (_, index) => index + 1,
                                        ).map((number) => (
                                            <button
                                                key={number}
                                                type="button"
                                                onClick={() => setPage(number)}
                                                className={`flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-medium ${
                                                    number === safePage
                                                        ? 'bg-olive-800 text-white'
                                                        : 'border border-olive-200 bg-white text-olive-800 hover:bg-earth-sand'
                                                }`}
                                                aria-current={
                                                    number === safePage
                                                        ? 'page'
                                                        : undefined
                                                }
                                            >
                                                {number}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={safePage >= totalPages}
                                        onClick={() =>
                                            setPage((current) =>
                                                Math.min(
                                                    totalPages,
                                                    current + 1,
                                                ),
                                            )
                                        }
                                        className="inline-flex min-h-11 items-center gap-1 rounded-full border border-olive-200 bg-white px-4 text-sm font-medium text-olive-800 transition hover:bg-earth-sand disabled:opacity-40"
                                    >
                                        Next
                                        <ForwardMark className="h-4 w-4" />
                                    </button>
                                </nav>
                            ) : null}
                        </div>

                        <aside
                            className="min-w-0 lg:sticky lg:top-28"
                            aria-label="Popular stories"
                        >
                            <div className="rounded-2xl border border-olive-200/80 bg-white p-5">
                                <h2 className="font-display text-lg font-semibold text-earth-dusk">
                                    Popular
                                </h2>
                                <div className="mt-4 flex flex-col gap-4">
                                    {popularItems.length === 0 ? (
                                        <p className="text-sm text-olive-500">
                                            More stories coming soon.
                                        </p>
                                    ) : (
                                        popularItems.map((item) => (
                                            <StoryCard
                                                key={item.id}
                                                article={item}
                                                variant="compact"
                                            />
                                        ))
                                    )}
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}

function CategoryChip({ label, active, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm transition ${
                active
                    ? 'bg-olive-800 font-semibold text-white'
                    : 'border border-olive-200 bg-white font-medium text-olive-700 hover:border-olive-300 hover:text-earth-dusk'
            }`}
        >
            {label}
        </button>
    );
}

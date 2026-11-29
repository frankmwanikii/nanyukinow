import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useId, useMemo, useState } from 'react';
import SiteLayout from '@/Layouts/SiteLayout';
import Pagination from '@/Components/site/Pagination';

const SORTS = [
    { value: 'featured', label: 'Featured' },
    { value: 'newest', label: 'Newest' },
    { value: 'price_asc', label: 'Price: low to high' },
    { value: 'price_desc', label: 'Price: high to low' },
    { value: 'name', label: 'Name A to Z' },
];

function formatKes(amount) {
    const value = Number(amount) || 0;
    return `KES ${value.toLocaleString('en-KE')}`;
}

function stockLabel(status) {
    if (status === 'out_of_stock') return 'Sold out';
    if (status === 'low_stock') return 'Low stock';
    if (status === 'made_to_order') return 'Made to order';
    return null;
}

function FilterCheck({
    name,
    checked,
    onChange,
    label,
    count,
    disabled = false,
}) {
    const id = useId();
    return (
        <label
            htmlFor={id}
            className={`flex cursor-pointer items-center justify-between gap-3 py-1.5 text-sm ${
                disabled ? 'cursor-not-allowed opacity-40' : 'text-olive-800'
            }`}
        >
            <span className="flex min-w-0 items-center gap-2.5">
                <input
                    id={id}
                    type="radio"
                    name={name}
                    checked={checked}
                    disabled={disabled}
                    onChange={onChange}
                    className="h-4 w-4 border-olive-300 text-olive-900 focus:ring-olive-700"
                />
                <span className="truncate">{label}</span>
            </span>
            {typeof count === 'number' ? (
                <span className="shrink-0 tabular-nums text-olive-400">
                    {count}
                </span>
            ) : null}
        </label>
    );
}

function FilterPanel({
    filters,
    categories,
    facets,
    priceBounds,
    draft,
    setDraft,
    onApply,
    onClear,
    showActions = false,
}) {
    return (
        <div className="space-y-7">
            <div>
                <p className="mb-2 text-sm font-semibold text-olive-950">
                    Category
                </p>
                <div className="space-y-0.5">
                    <FilterCheck
                        name="merch-category"
                        checked={!draft.category}
                        onChange={() =>
                            setDraft((prev) => ({ ...prev, category: '' }))
                        }
                        label="All"
                    />
                    {categories.map((category) => (
                        <FilterCheck
                            key={category.slug}
                            name="merch-category"
                            checked={draft.category === category.slug}
                            onChange={() =>
                                setDraft((prev) => ({
                                    ...prev,
                                    category: category.slug,
                                }))
                            }
                            label={category.name}
                            count={category.count}
                            disabled={category.count === 0}
                        />
                    ))}
                </div>
            </div>

            <div>
                <p className="mb-2 text-sm font-semibold text-olive-950">
                    Price (KES)
                </p>
                <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                        <span className="mb-1 block text-xs text-olive-500">
                            Min
                        </span>
                        <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={draft.min_price}
                            placeholder={String(priceBounds.min ?? 0)}
                            onChange={(e) =>
                                setDraft((prev) => ({
                                    ...prev,
                                    min_price: e.target.value,
                                }))
                            }
                            className="w-full border border-olive-200 bg-white px-2.5 py-2 text-sm text-olive-900 outline-none focus:border-olive-500"
                        />
                    </label>
                    <label className="block">
                        <span className="mb-1 block text-xs text-olive-500">
                            Max
                        </span>
                        <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={draft.max_price}
                            placeholder={String(priceBounds.max ?? 0)}
                            onChange={(e) =>
                                setDraft((prev) => ({
                                    ...prev,
                                    max_price: e.target.value,
                                }))
                            }
                            className="w-full border border-olive-200 bg-white px-2.5 py-2 text-sm text-olive-900 outline-none focus:border-olive-500"
                        />
                    </label>
                </div>
            </div>

            {facets.sizes?.length ? (
                <div>
                    <p className="mb-2 text-sm font-semibold text-olive-950">
                        Size
                    </p>
                    <div className="space-y-0.5">
                        <FilterCheck
                            name="merch-size"
                            checked={!draft.size}
                            onChange={() =>
                                setDraft((prev) => ({ ...prev, size: '' }))
                            }
                            label="Any"
                        />
                        {facets.sizes.map((item) => (
                            <FilterCheck
                                key={item.value}
                                name="merch-size"
                                checked={draft.size === item.value}
                                onChange={() =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        size: item.value,
                                    }))
                                }
                                label={item.value}
                                count={item.count}
                            />
                        ))}
                    </div>
                </div>
            ) : null}

            {facets.colors?.length ? (
                <div>
                    <p className="mb-2 text-sm font-semibold text-olive-950">
                        Color
                    </p>
                    <div className="space-y-0.5">
                        <FilterCheck
                            name="merch-color"
                            checked={!draft.color}
                            onChange={() =>
                                setDraft((prev) => ({ ...prev, color: '' }))
                            }
                            label="Any"
                        />
                        {facets.colors.map((item) => (
                            <FilterCheck
                                key={item.value}
                                name="merch-color"
                                checked={draft.color === item.value}
                                onChange={() =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        color: item.value,
                                    }))
                                }
                                label={item.value}
                                count={item.count}
                            />
                        ))}
                    </div>
                </div>
            ) : null}

            <div>
                <p className="mb-2 text-sm font-semibold text-olive-950">
                    Availability
                </p>
                <div className="space-y-0.5">
                    <FilterCheck
                        name="merch-availability"
                        checked={!draft.availability}
                        onChange={() =>
                            setDraft((prev) => ({
                                ...prev,
                                availability: '',
                            }))
                        }
                        label="Any"
                    />
                    {(facets.availability || []).map((item) => (
                        <FilterCheck
                            key={item.value}
                            name="merch-availability"
                            checked={draft.availability === item.value}
                            onChange={() =>
                                setDraft((prev) => ({
                                    ...prev,
                                    availability: item.value,
                                }))
                            }
                            label={item.label}
                            count={item.count}
                            disabled={item.count === 0}
                        />
                    ))}
                </div>
            </div>

            {showActions ? (
                <div className="flex gap-2 border-t border-olive-200 pt-4">
                    <button
                        type="button"
                        onClick={onClear}
                        className="flex-1 border border-olive-300 px-3 py-2.5 text-sm font-semibold text-olive-800"
                    >
                        Clear
                    </button>
                    <button
                        type="button"
                        onClick={onApply}
                        className="flex-1 bg-olive-900 px-3 py-2.5 text-sm font-semibold text-white"
                    >
                        Show results
                    </button>
                </div>
            ) : (
                <div className="flex flex-col gap-2 border-t border-olive-200 pt-4">
                    <button
                        type="button"
                        onClick={onApply}
                        className="w-full bg-olive-900 px-3 py-2.5 text-sm font-semibold text-white"
                    >
                        Apply filters
                    </button>
                    {(filters.category ||
                        filters.color ||
                        filters.size ||
                        filters.availability ||
                        filters.min_price != null ||
                        filters.max_price != null ||
                        filters.q) && (
                        <button
                            type="button"
                            onClick={onClear}
                            className="w-full text-sm font-medium text-olive-600 underline-offset-2 hover:underline"
                        >
                            Clear all
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

function ProductCard({ product }) {
    const badge = stockLabel(product.stockStatus);

    return (
        <Link
            href={route('merch.show', product.slug)}
            prefetch
            className="group flex min-w-0 flex-col outline-none focus-visible:ring-2 focus-visible:ring-olive-700 focus-visible:ring-offset-2"
        >
            <div className="relative aspect-[4/5] overflow-hidden bg-olive-200/60">
                {product.image ? (
                    <img
                        src={product.image}
                        alt=""
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm text-olive-500">
                        No image
                    </div>
                )}
                {badge ? (
                    <span className="absolute left-2 top-2 bg-olive-950/90 px-2 py-1 text-[11px] font-semibold text-white">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="flex flex-1 flex-col gap-1 pt-3">
                {product.category ? (
                    <p className="text-xs text-olive-500">{product.category}</p>
                ) : null}
                <h2 className="text-[15px] font-semibold leading-snug text-olive-950 transition group-hover:text-olive-700">
                    {product.name}
                </h2>
                <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-1">
                    <p className="text-sm font-semibold tabular-nums text-olive-950">
                        {formatKes(product.price)}
                    </p>
                    {product.compareAtPrice &&
                    product.compareAtPrice > product.price ? (
                        <p className="text-xs tabular-nums text-olive-400 line-through">
                            {formatKes(product.compareAtPrice)}
                        </p>
                    ) : null}
                </div>
            </div>
        </Link>
    );
}

function filtersToParams(filters) {
    const params = {};
    if (filters.q?.trim()) params.q = filters.q.trim();
    if (filters.category) params.category = filters.category;
    if (filters.color) params.color = filters.color;
    if (filters.size) params.size = filters.size;
    if (filters.availability) params.availability = filters.availability;
    if (filters.sort && filters.sort !== 'featured') params.sort = filters.sort;
    if (filters.min_price !== '' && filters.min_price != null) {
        params.min_price = Number(filters.min_price);
    }
    if (filters.max_price !== '' && filters.max_price != null) {
        params.max_price = Number(filters.max_price);
    }
    if (filters.page && Number(filters.page) > 1) {
        params.page = Number(filters.page);
    }
    return params;
}

function activeChips(filters, categories) {
    const chips = [];
    if (filters.q) {
        chips.push({ key: 'q', label: `“${filters.q}”` });
    }
    if (filters.category) {
        const name =
            categories.find((c) => c.slug === filters.category)?.name ||
            filters.category;
        chips.push({ key: 'category', label: name });
    }
    if (filters.color) {
        chips.push({ key: 'color', label: filters.color });
    }
    if (filters.size) {
        chips.push({ key: 'size', label: `Size ${filters.size}` });
    }
    if (filters.availability === 'in_stock') {
        chips.push({ key: 'availability', label: 'In stock' });
    }
    if (filters.availability === 'out_of_stock') {
        chips.push({ key: 'availability', label: 'Out of stock' });
    }
    if (filters.min_price != null) {
        chips.push({
            key: 'min_price',
            label: `From ${formatKes(filters.min_price)}`,
        });
    }
    if (filters.max_price != null) {
        chips.push({
            key: 'max_price',
            label: `Up to ${formatKes(filters.max_price)}`,
        });
    }
    return chips;
}

export default function MerchIndex({
    products,
    categories = [],
    facets = { colors: [], sizes: [], availability: [] },
    priceBounds = { min: 0, max: 0 },
    filters: initialFilters = {},
}) {
    const [q, setQ] = useState(initialFilters.q || '');
    const [sort, setSort] = useState(initialFilters.sort || 'featured');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [draft, setDraft] = useState({
        category: initialFilters.category || '',
        color: initialFilters.color || '',
        size: initialFilters.size || '',
        availability: initialFilters.availability || '',
        min_price:
            initialFilters.min_price != null
                ? String(initialFilters.min_price)
                : '',
        max_price:
            initialFilters.max_price != null
                ? String(initialFilters.max_price)
                : '',
    });

    useEffect(() => {
        setQ(initialFilters.q || '');
        setSort(initialFilters.sort || 'featured');
        setDraft({
            category: initialFilters.category || '',
            color: initialFilters.color || '',
            size: initialFilters.size || '',
            availability: initialFilters.availability || '',
            min_price:
                initialFilters.min_price != null
                    ? String(initialFilters.min_price)
                    : '',
            max_price:
                initialFilters.max_price != null
                    ? String(initialFilters.max_price)
                    : '',
        });
    }, [initialFilters]);

    useEffect(() => {
        if (!drawerOpen) return undefined;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previous;
        };
    }, [drawerOpen]);

    const chips = useMemo(
        () => activeChips(initialFilters, categories),
        [initialFilters, categories],
    );

    const visit = (next, { replace = true } = {}) => {
        router.get(route('merch.index'), filtersToParams(next), {
            preserveState: true,
            preserveScroll: true,
            replace,
        });
    };

    const applyDraft = (extra = {}) => {
        visit({
            q,
            sort,
            ...draft,
            ...extra,
        });
        setDrawerOpen(false);
    };

    const clearAll = () => {
        setQ('');
        setSort('featured');
        setDraft({
            category: '',
            color: '',
            size: '',
            availability: '',
            min_price: '',
            max_price: '',
        });
        visit({
            q: '',
            sort: 'featured',
            category: '',
            color: '',
            size: '',
            availability: '',
            min_price: '',
            max_price: '',
        });
        setDrawerOpen(false);
    };

    const removeChip = (key) => {
        const next = {
            q: initialFilters.q || '',
            sort: initialFilters.sort || 'featured',
            category: initialFilters.category || '',
            color: initialFilters.color || '',
            size: initialFilters.size || '',
            availability: initialFilters.availability || '',
            min_price:
                initialFilters.min_price != null
                    ? String(initialFilters.min_price)
                    : '',
            max_price:
                initialFilters.max_price != null
                    ? String(initialFilters.max_price)
                    : '',
            [key]: key === 'min_price' || key === 'max_price' ? '' : '',
        };
        if (key === 'q') setQ('');
        setDraft((prev) => ({ ...prev, [key]: '' }));
        visit(next);
    };

    const total = products?.total ?? 0;
    const pageItems = products?.data ?? [];
    const currentPage = products?.current_page ?? 1;
    const lastPage = products?.last_page ?? 1;
    const activeFilterCount = chips.length;

    return (
        <SiteLayout
            title="Merch"
            description="Nanyuki Now apparel, bags, and highland marks. Browse and order."
            compactNav
        >
            <Head title="Merch" />

            <div className="border-b border-olive-200/80 bg-earth-sand pt-28 sm:pt-32">
                <div className="mx-auto max-w-site px-4 pb-8 pt-2 sm:px-6 sm:pb-10 lg:px-8">
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-olive-950 sm:text-4xl">
                        Merch
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-olive-700 sm:text-base">
                        Soft tees, caps, and highland marks for people who know
                        this town.
                    </p>
                </div>
            </div>

            <div className="mx-auto max-w-site px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <form
                        className="relative min-w-0 flex-1 sm:max-w-md"
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyDraft({ q });
                        }}
                    >
                        <label htmlFor="merch-search" className="sr-only">
                            Search merch
                        </label>
                        <input
                            id="merch-search"
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search merch"
                            className="w-full border border-olive-200 bg-white py-2.5 pl-3 pr-10 text-sm text-olive-900 outline-none placeholder:text-olive-400 focus:border-olive-500"
                        />
                        <button
                            type="submit"
                            className="absolute inset-y-0 right-0 px-3 text-olive-600"
                            aria-label="Search"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="11"
                                    cy="11"
                                    r="6.5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                />
                                <path
                                    d="m16 16 3.5 3.5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </button>
                    </form>

                    <div className="flex items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            className="inline-flex h-11 shrink-0 items-center gap-2 border border-olive-300 bg-white px-3.5 text-sm font-semibold text-olive-900 lg:hidden"
                        >
                            Filters
                            {activeFilterCount > 0 ? (
                                <span className="inline-flex h-5 min-w-5 items-center justify-center bg-mustard px-1 text-[11px] font-bold text-olive-950">
                                    {activeFilterCount}
                                </span>
                            ) : null}
                        </button>

                        <label className="flex shrink-0 items-center gap-2 text-sm text-olive-700">
                            <span className="sr-only sm:not-sr-only">Sort</span>
                            <select
                                value={sort}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    setSort(next);
                                    visit({
                                        ...initialFilters,
                                        q,
                                        sort: next,
                                        category: draft.category,
                                        color: draft.color,
                                        size: draft.size,
                                        availability: draft.availability,
                                        min_price: draft.min_price,
                                        max_price: draft.max_price,
                                    });
                                }}
                                className="h-11 border border-olive-200 bg-white px-2.5 text-sm font-medium text-olive-900 outline-none focus:border-olive-500"
                            >
                                {SORTS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                </div>

                {chips.length > 0 ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        {chips.map((chip) => (
                            <button
                                key={chip.key}
                                type="button"
                                onClick={() => removeChip(chip.key)}
                                className="inline-flex items-center gap-1.5 border border-olive-300 bg-white px-2.5 py-1 text-xs font-medium text-olive-800"
                            >
                                {chip.label}
                                <span aria-hidden="true" className="text-olive-400">
                                    ×
                                </span>
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={clearAll}
                            className="text-xs font-semibold text-olive-600 underline-offset-2 hover:underline"
                        >
                            Clear all
                        </button>
                    </div>
                ) : null}

                <p className="mt-4 text-sm text-olive-600" aria-live="polite">
                    {total === 0
                        ? 'No products match these filters'
                        : `${products.from ?? 1}–${products.to ?? total} of ${total} ${
                              total === 1 ? 'product' : 'products'
                          }`}
                </p>

                <div className="mt-6 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
                    <aside className="hidden lg:block">
                        <div className="sticky top-24 border border-olive-200 bg-white p-5">
                            <FilterPanel
                                filters={initialFilters}
                                categories={categories}
                                facets={facets}
                                priceBounds={priceBounds}
                                draft={draft}
                                setDraft={setDraft}
                                onApply={() => applyDraft()}
                                onClear={clearAll}
                            />
                        </div>
                    </aside>

                    <div className="min-w-0">
                        {pageItems.length === 0 ? (
                            <div className="border border-dashed border-olive-300 bg-white/70 px-6 py-16 text-center">
                                <p className="font-display text-xl font-semibold text-olive-950">
                                    Nothing here yet
                                </p>
                                <p className="mt-2 text-sm text-olive-600">
                                    Loosen a filter or clear all to see the full
                                    shop.
                                </p>
                                <button
                                    type="button"
                                    onClick={clearAll}
                                    className="mt-5 inline-flex bg-olive-900 px-4 py-2.5 text-sm font-semibold text-white"
                                >
                                    Clear filters
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3">
                                    {pageItems.map((product) => (
                                        <ProductCard
                                            key={product.id}
                                            product={product}
                                        />
                                    ))}
                                </div>

                                <div className="mt-10">
                                    <Pagination
                                        page={currentPage}
                                        totalPages={lastPage}
                                        onPageChange={(nextPage) => {
                                            visit(
                                                {
                                                    ...initialFilters,
                                                    q,
                                                    sort,
                                                    category: draft.category,
                                                    color: draft.color,
                                                    size: draft.size,
                                                    availability:
                                                        draft.availability,
                                                    min_price: draft.min_price,
                                                    max_price: draft.max_price,
                                                    page: nextPage,
                                                },
                                                { replace: false },
                                            );
                                            window.scrollTo({
                                                top: 0,
                                                behavior: 'smooth',
                                            });
                                        }}
                                        label="Merch pagination"
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {drawerOpen ? (
                <div className="fixed inset-0 z-[80] lg:hidden">
                    <button
                        type="button"
                        aria-label="Close filters"
                        className="absolute inset-0 bg-olive-950/50"
                        onClick={() => setDrawerOpen(false)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Filters"
                        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-earth-sand shadow-lift"
                    >
                        <div className="flex items-center justify-between border-b border-olive-200 px-4 py-4">
                            <h2 className="font-display text-lg font-semibold text-olive-950">
                                Filters
                            </h2>
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="p-2 text-olive-700"
                                aria-label="Close"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M6 6l12 12M18 6 6 18"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto px-4 py-5">
                            <FilterPanel
                                filters={initialFilters}
                                categories={categories}
                                facets={facets}
                                priceBounds={priceBounds}
                                draft={draft}
                                setDraft={setDraft}
                                onApply={() => applyDraft()}
                                onClear={clearAll}
                                showActions
                            />
                        </div>
                    </div>
                </div>
            ) : null}
        </SiteLayout>
    );
}

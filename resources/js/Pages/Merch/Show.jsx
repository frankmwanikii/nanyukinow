import { Head, Link } from '@inertiajs/react';
import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import SiteLayout from '@/Layouts/SiteLayout';
import { useMerchCart } from '@/hooks/useMerchCart';

function formatKes(amount) {
    const value = Number(amount) || 0;
    return `KES ${value.toLocaleString('en-KE')}`;
}

function stockCopy(status) {
    if (status === 'out_of_stock') {
        return { label: 'Sold out', tone: 'text-olive-500' };
    }
    if (status === 'low_stock') {
        return { label: 'Low stock', tone: 'text-mustard' };
    }
    if (status === 'made_to_order') {
        return { label: 'Made to order', tone: 'text-olive-700' };
    }
    return { label: 'In stock', tone: 'text-olive-700' };
}

function whatsappHref(phone, productName) {
    if (!phone) return null;
    const text = encodeURIComponent(
        `Hi, I want to order: ${productName} (from Nanyuki Now Merch)`,
    );
    return `https://wa.me/${phone}?text=${text}`;
}

function MagnifierMark({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle
                cx="10.5"
                cy="10.5"
                r="5.75"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <path
                d="m15.2 15.2 4.3 4.3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

function ChevronMark({ className = '', direction = 'left' }) {
    const d =
        direction === 'right'
            ? 'M9 6.5 14.5 12 9 17.5'
            : 'M15 6.5 9.5 12 15 17.5';
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                d={d}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function CloseMark({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                d="M6 6l12 12M18 6 6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

function GalleryLightbox({
    images,
    index,
    onClose,
    onSelect,
    productName,
}) {
    const titleId = useId();
    const safeIndex = Math.min(Math.max(0, index), Math.max(0, images.length - 1));
    const current = images[safeIndex] || null;
    const hasMany = images.length > 1;

    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (!hasMany) return;
            if (e.key === 'ArrowLeft') {
                onSelect(safeIndex <= 0 ? images.length - 1 : safeIndex - 1);
            }
            if (e.key === 'ArrowRight') {
                onSelect(safeIndex >= images.length - 1 ? 0 : safeIndex + 1);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
        };
    }, [hasMany, images.length, onClose, onSelect, safeIndex]);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 z-[1400] flex items-center justify-center p-3 sm:p-6">
            <button
                type="button"
                aria-label="Close gallery"
                className="absolute inset-0 bg-olive-950/70"
                onClick={onClose}
            />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="relative z-10 flex max-h-[min(92vh,880px)] w-full max-w-3xl flex-col overflow-hidden border border-olive-200 bg-white shadow-lift"
            >
                <div className="flex items-center justify-between gap-3 border-b border-olive-100 px-4 py-3">
                    <p
                        id={titleId}
                        className="min-w-0 truncate text-sm font-semibold text-olive-950"
                    >
                        {productName}
                        <span className="ml-2 font-medium text-olive-500">
                            {safeIndex + 1}/{images.length}
                        </span>
                    </p>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-olive-700 hover:bg-olive-50"
                        aria-label="Close"
                    >
                        <CloseMark className="h-5 w-5" />
                    </button>
                </div>

                <div className="relative flex min-h-0 flex-1 items-center justify-center bg-earth-sand px-12 py-6 sm:px-16">
                    <button
                        type="button"
                        disabled={!hasMany}
                        onClick={() =>
                            onSelect(
                                safeIndex <= 0
                                    ? images.length - 1
                                    : safeIndex - 1,
                            )
                        }
                        className="absolute left-2 inline-flex h-11 w-11 items-center justify-center border border-olive-200 bg-white text-olive-900 disabled:cursor-not-allowed disabled:opacity-30 sm:left-3"
                        aria-label="Previous image"
                    >
                        <ChevronMark className="h-5 w-5" direction="left" />
                    </button>
                    <button
                        type="button"
                        disabled={!hasMany}
                        onClick={() =>
                            onSelect(
                                safeIndex >= images.length - 1
                                    ? 0
                                    : safeIndex + 1,
                            )
                        }
                        className="absolute right-2 inline-flex h-11 w-11 items-center justify-center border border-olive-200 bg-white text-olive-900 disabled:cursor-not-allowed disabled:opacity-30 sm:right-3"
                        aria-label="Next image"
                    >
                        <ChevronMark className="h-5 w-5" direction="right" />
                    </button>

                    {current ? (
                        <img
                            src={current}
                            alt={`${productName}, view ${safeIndex + 1}`}
                            className="max-h-[min(58vh,560px)] max-w-full object-contain"
                        />
                    ) : null}
                </div>

                {hasMany ? (
                    <div className="border-t border-olive-100 px-4 py-3">
                        <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {images.map((url, i) => (
                                <button
                                    key={`lightbox-thumb-${i}`}
                                    type="button"
                                    onClick={() => onSelect(i)}
                                    className={`h-16 w-14 shrink-0 overflow-hidden border-2 ${
                                        i === safeIndex
                                            ? 'border-olive-900'
                                            : 'border-olive-200'
                                    }`}
                                    aria-label={`View image ${i + 1}`}
                                    aria-current={
                                        i === safeIndex ? 'true' : undefined
                                    }
                                >
                                    <img
                                        src={url}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>
        </div>,
        document.body,
    );
}

function ProductGallery({ images, productName }) {
    const [activeImage, setActiveImage] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);

    const safeIndex = Math.min(
        activeImage,
        Math.max(0, images.length - 1),
    );
    const current = images[safeIndex] || null;

    return (
        <div className="min-w-0">
            <div className="mx-auto w-full max-w-[22rem] sm:max-w-[26rem] lg:mx-0 lg:max-w-[28rem]">
                <button
                    type="button"
                    onClick={() => current && setLightboxOpen(true)}
                    className="group relative block aspect-square w-full overflow-hidden border border-olive-200 bg-white text-left outline-none focus-visible:ring-2 focus-visible:ring-olive-700 focus-visible:ring-offset-2"
                    aria-label={
                        current
                            ? `Open larger view of ${productName}`
                            : 'No product image'
                    }
                >
                    {current ? (
                        <img
                            src={current}
                            alt={productName}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center text-sm text-olive-500">
                            No image
                        </div>
                    )}

                    {current ? (
                        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center bg-olive-950/80 text-white shadow-soft">
                            <MagnifierMark className="h-4 w-4" />
                        </span>
                    ) : null}
                </button>

                {images.length > 1 ? (
                    <div className="mt-3">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-olive-500">
                                {safeIndex + 1} of {images.length} views
                            </p>
                            <button
                                type="button"
                                onClick={() => setLightboxOpen(true)}
                                className="text-xs font-semibold text-olive-800 underline-offset-2 hover:underline"
                            >
                                See all photos
                            </button>
                        </div>
                        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {images.map((url, index) => (
                                <button
                                    key={`${url}-${index}`}
                                    type="button"
                                    onClick={() => setActiveImage(index)}
                                    className={`h-16 w-14 shrink-0 overflow-hidden border-2 ${
                                        index === safeIndex
                                            ? 'border-olive-900'
                                            : 'border-olive-200 hover:border-olive-400'
                                    }`}
                                    aria-label={`View image ${index + 1}`}
                                    aria-current={
                                        index === safeIndex ? 'true' : undefined
                                    }
                                >
                                    <img
                                        src={url}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>

            {lightboxOpen && images.length > 0 ? (
                <GalleryLightbox
                    images={images}
                    index={safeIndex}
                    productName={productName}
                    onClose={() => setLightboxOpen(false)}
                    onSelect={setActiveImage}
                />
            ) : null}
        </div>
    );
}

export default function MerchShow({
    product,
    related = [],
    orderWhatsapp = null,
}) {
    const { addItem } = useMerchCart();
    const images = useMemo(() => {
        const list = Array.isArray(product.gallery) ? product.gallery : [];
        if (list.length) return list;
        return product.image ? [product.image] : [];
    }, [product]);

    const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || '');
    const [selectedColor, setSelectedColor] = useState(
        product.colors?.[0] || '',
    );

    const stock = stockCopy(product.stockStatus);
    const orderUrl =
        product.buyUrl ||
        whatsappHref(
            orderWhatsapp,
            [
                product.name,
                selectedSize ? `Size ${selectedSize}` : null,
                selectedColor || null,
            ]
                .filter(Boolean)
                .join(', '),
        );

    const addToCart = () => {
        addItem(product, {
            color: selectedColor || null,
            size: selectedSize || null,
            qty: 1,
        });
    };

    return (
        <SiteLayout
            title={product.name}
            description={
                product.description ||
                `${product.name} from Nanyuki Now Merch.`
            }
            compactNav
        >
            <Head title={product.name} />

            <div className="mx-auto max-w-site px-4 pb-6 pt-28 sm:px-6 sm:pb-8 sm:pt-32 lg:px-8">
                <nav className="mb-6 text-sm text-olive-600">
                    <Link
                        href={route('merch.index')}
                        className="font-medium hover:text-olive-950"
                    >
                        Merch
                    </Link>
                    {product.category ? (
                        <>
                            <span className="mx-1.5 text-olive-300">/</span>
                            <Link
                                href={route('merch.index', {
                                    category: product.categorySlug,
                                })}
                                className="font-medium hover:text-olive-950"
                            >
                                {product.category}
                            </Link>
                        </>
                    ) : null}
                    <span className="mx-1.5 text-olive-300">/</span>
                    <span className="text-olive-900">{product.name}</span>
                </nav>

                <div className="grid gap-8 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:gap-10 lg:items-start xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
                    <ProductGallery images={images} productName={product.name} />

                    <div className="min-w-0">
                        <h1 className="font-display text-3xl font-semibold tracking-tight text-olive-950 sm:text-4xl">
                            {product.name}
                        </h1>

                        <div className="mt-4 flex flex-wrap items-baseline gap-3">
                            <p className="text-xl font-semibold tabular-nums text-olive-950">
                                {formatKes(product.price)}
                            </p>
                            {product.compareAtPrice &&
                            product.compareAtPrice > product.price ? (
                                <p className="text-sm tabular-nums text-olive-400 line-through">
                                    {formatKes(product.compareAtPrice)}
                                </p>
                            ) : null}
                        </div>

                        <p className={`mt-2 text-sm font-medium ${stock.tone}`}>
                            {stock.label}
                        </p>

                        {product.description ? (
                            <p className="mt-5 max-w-prose text-[15px] leading-relaxed text-earth-dusk">
                                {product.description}
                            </p>
                        ) : null}

                        {product.colors?.length ? (
                            <div className="mt-7">
                                <p className="text-sm font-semibold text-olive-950">
                                    Color
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {product.colors.map((color) => {
                                        const active = selectedColor === color;
                                        return (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedColor(color)
                                                }
                                                className={`min-h-11 border px-3 py-2 text-sm font-medium ${
                                                    active
                                                        ? 'border-olive-900 bg-olive-900 text-white'
                                                        : 'border-olive-300 bg-white text-olive-800'
                                                }`}
                                            >
                                                {color}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        {product.sizes?.length ? (
                            <div className="mt-6">
                                <p className="text-sm font-semibold text-olive-950">
                                    Size
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {product.sizes.map((size) => {
                                        const active = selectedSize === size;
                                        return (
                                            <button
                                                key={size}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedSize(size)
                                                }
                                                className={`min-h-11 min-w-11 border px-3 py-2 text-sm font-medium ${
                                                    active
                                                        ? 'border-olive-900 bg-olive-900 text-white'
                                                        : 'border-olive-300 bg-white text-olive-800'
                                                }`}
                                            >
                                                {size}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                            {product.available ? (
                                <button
                                    type="button"
                                    onClick={addToCart}
                                    className="inline-flex min-h-12 items-center justify-center bg-mustard px-5 text-sm font-bold text-olive-950 transition hover:brightness-95"
                                >
                                    Add to cart
                                </button>
                            ) : (
                                <span className="inline-flex min-h-12 items-center justify-center border border-olive-300 px-5 text-sm font-semibold text-olive-500">
                                    Currently unavailable
                                </span>
                            )}
                            {orderUrl && product.available ? (
                                <a
                                    href={orderUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-12 items-center justify-center border border-olive-300 bg-white px-5 text-sm font-semibold text-olive-900"
                                >
                                    {product.buyUrl ? 'Buy now' : 'WhatsApp'}
                                </a>
                            ) : null}
                            <Link
                                href={route('merch.index')}
                                className="inline-flex min-h-12 items-center justify-center border border-olive-300 bg-white px-5 text-sm font-semibold text-olive-900"
                            >
                                Back to shop
                            </Link>
                        </div>
                    </div>
                </div>

                {related.length > 0 ? (
                    <section className="mt-16 border-t border-olive-200 pt-10">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <h2 className="font-display text-2xl font-semibold text-olive-950">
                                More {product.category || 'merch'}
                            </h2>
                            {product.categorySlug ? (
                                <Link
                                    href={route('merch.index', {
                                        category: product.categorySlug,
                                    })}
                                    className="text-sm font-semibold text-olive-800 underline-offset-2 hover:underline"
                                >
                                    See all in {product.category}
                                </Link>
                            ) : null}
                        </div>
                        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
                            {related.map((item) => (
                                <Link
                                    key={item.id}
                                    href={route('merch.show', item.slug)}
                                    prefetch
                                    className="group min-w-0"
                                >
                                    <div className="aspect-square overflow-hidden border border-olive-200 bg-white">
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt=""
                                                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                                                loading="lazy"
                                            />
                                        ) : null}
                                    </div>
                                    <p className="mt-3 text-sm font-semibold text-olive-950">
                                        {item.name}
                                    </p>
                                    <p className="mt-1 text-sm tabular-nums text-olive-700">
                                        {formatKes(item.price)}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </section>
                ) : null}
            </div>
        </SiteLayout>
    );
}

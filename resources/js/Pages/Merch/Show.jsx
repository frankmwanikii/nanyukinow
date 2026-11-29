import { Head, Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import SiteLayout from '@/Layouts/SiteLayout';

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

export default function MerchShow({
    product,
    related = [],
    orderWhatsapp = null,
}) {
    const images = useMemo(() => {
        const list = Array.isArray(product.gallery) ? product.gallery : [];
        if (list.length) return list;
        return product.image ? [product.image] : [];
    }, [product]);

    const [activeImage, setActiveImage] = useState(0);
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

    const current = images[activeImage] || null;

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

                <div className="grid gap-8 lg:grid-cols-2 lg:gap-12 lg:items-start">
                    <div className="min-w-0">
                        <div className="aspect-[4/5] overflow-hidden bg-olive-200/50">
                            {current ? (
                                <img
                                    src={current}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-sm text-olive-500">
                                    No image
                                </div>
                            )}
                        </div>
                        {images.length > 1 ? (
                            <div className="mt-3 flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                {images.map((url, index) => (
                                    <button
                                        key={`${url}-${index}`}
                                        type="button"
                                        onClick={() => setActiveImage(index)}
                                        className={`h-16 w-14 shrink-0 overflow-hidden border-2 ${
                                            index === activeImage
                                                ? 'border-olive-900'
                                                : 'border-transparent'
                                        }`}
                                        aria-label={`View image ${index + 1}`}
                                    >
                                        <img
                                            src={url}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>

                    <div className="min-w-0">
                        {product.category ? (
                            <p className="text-sm text-olive-500">
                                {product.category}
                            </p>
                        ) : null}
                        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-olive-950 sm:text-4xl">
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
                            <p className="mt-5 max-w-prose text-[15px] leading-relaxed text-olive-800">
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

                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            {orderUrl && product.available ? (
                                <a
                                    href={orderUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-12 items-center justify-center bg-mustard px-5 text-sm font-bold text-olive-950 transition hover:brightness-95"
                                >
                                    {product.buyUrl
                                        ? 'Buy now'
                                        : 'Order on WhatsApp'}
                                </a>
                            ) : null}
                            {!product.available ? (
                                <span className="inline-flex min-h-12 items-center justify-center border border-olive-300 px-5 text-sm font-semibold text-olive-500">
                                    Currently unavailable
                                </span>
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
                        <h2 className="font-display text-2xl font-semibold text-olive-950">
                            You may also like
                        </h2>
                        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
                            {related.map((item) => (
                                <Link
                                    key={item.id}
                                    href={route('merch.show', item.slug)}
                                    prefetch
                                    className="group min-w-0"
                                >
                                    <div className="aspect-[4/5] overflow-hidden bg-olive-200/50">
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

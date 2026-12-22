import { Link } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Smartphone, Trash2 } from '@/Components/site/LucideCompat';
import { COUNTRIES } from '@/data/countries';
import { useMerchCartOptional } from '@/hooks/useMerchCart';

function formatKes(amount) {
    return `KES ${Number(amount || 0).toLocaleString('en-KE')}`;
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

export default function MerchCartDrawer() {
    const cart = useMerchCartOptional();
    const titleId = useId();
    const [step, setStep] = useState('cart'); // cart | checkout | pending | paid
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [addressLine1, setAddressLine1] = useState('');
    const [addressLine2, setAddressLine2] = useState('');
    const [city, setCity] = useState('');
    const [region, setRegion] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [countryCode, setCountryCode] = useState('KE');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [orderRef, setOrderRef] = useState(null);
    const [statusMessage, setStatusMessage] = useState('');

    useEffect(() => {
        if (!cart?.open) return undefined;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => {
            if (e.key === 'Escape') cart.setOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
        };
    }, [cart]);

    useEffect(() => {
        if (!cart?.open) {
            setStep('cart');
            setError(null);
            setBusy(false);
        }
    }, [cart?.open]);

    useEffect(() => {
        if (step !== 'pending' || !orderRef) return undefined;

        let cancelled = false;
        const poll = async () => {
            try {
                const { data } = await axios.get(route('merch.checkout.status'), {
                    params: { reference: orderRef },
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });
                if (cancelled) return;
                if (data?.paid || data?.status === 'paid') {
                    setStep('paid');
                    setStatusMessage('Payment received. Your merch order is confirmed.');
                    cart?.clear();
                    return;
                }
                if (data?.status === 'cancelled' || data?.status === 'failed') {
                    setStep('checkout');
                    setError('Payment was not completed. You can try again.');
                }
            } catch {
                // keep polling
            }
        };

        poll();
        const timer = window.setInterval(poll, 3500);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [step, orderRef, cart]);

    if (!cart || typeof document === 'undefined') return null;

    const {
        open,
        setOpen,
        items,
        count,
        subtotal,
        updateQty,
        removeItem,
        lineKey,
    } = cart;

    if (!open) return null;

    const csrf =
        document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') || '';
    const selectedCountry = COUNTRIES.find(
        (country) => country.code === countryCode,
    );

    const pay = async (e) => {
        e.preventDefault();
        if (busy || items.length === 0) return;
        setBusy(true);
        setError(null);
        try {
            const { data } = await axios.post(
                route('merch.checkout'),
                {
                    customer_name: name.trim(),
                    customer_phone: phone.trim(),
                    customer_email: email.trim() || null,
                    shipping_address: {
                        address_line_1: addressLine1.trim(),
                        address_line_2: addressLine2.trim() || null,
                        city: city.trim(),
                        region: region.trim() || null,
                        postal_code: postalCode.trim() || null,
                        country_code: countryCode,
                        country_name: selectedCountry?.name || '',
                    },
                    items: items.map((row) => ({
                        product_id: row.productId,
                        qty: row.qty,
                        color: row.color,
                        size: row.size,
                    })),
                },
                {
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrf,
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                },
            );

            if (!data?.ok) {
                setError(data?.message || 'Could not start payment.');
                return;
            }

            setOrderRef(data.order_reference);
            setStatusMessage(
                data.message ||
                    'Check your phone and approve the M-Pesa prompt.',
            );
            setStep('pending');
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    err?.response?.data?.errors?.customer_phone?.[0] ||
                    'Could not start payment. Try again.',
            );
        } finally {
            setBusy(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[1300]">
            <button
                type="button"
                aria-label="Close cart"
                className="absolute inset-0 bg-olive-950/45"
                onClick={() => setOpen(false)}
            />

            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="absolute inset-x-0 bottom-0 flex max-h-[min(92dvh,40rem)] w-full flex-col rounded-t-2xl bg-earth-sand shadow-lift sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:max-w-[26rem] sm:rounded-none"
            >
                <div
                    className="flex justify-center pt-2 sm:hidden"
                    aria-hidden="true"
                >
                    <span className="h-1 w-10 rounded-full bg-olive-300" />
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-olive-200 px-4 py-3 sm:py-4">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="font-display text-lg font-semibold text-olive-950"
                        >
                            {step === 'paid'
                                ? 'Order confirmed'
                                : step === 'pending'
                                  ? 'Waiting for M-Pesa'
                                  : step === 'checkout'
                                    ? 'Checkout'
                                    : 'Your cart'}
                        </h2>
                        {step === 'cart' ? (
                            <p className="text-xs text-olive-500">
                                {count === 0
                                    ? 'No items yet'
                                    : `${count} ${count === 1 ? 'item' : 'items'}`}
                            </p>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="inline-flex h-11 w-11 items-center justify-center text-olive-700 hover:bg-olive-100"
                        aria-label="Close"
                    >
                        <CloseMark className="h-5 w-5" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                    {step === 'cart' ? (
                        items.length === 0 ? (
                            <div className="py-10 text-center">
                                <p className="font-display text-xl font-semibold text-olive-950">
                                    Cart is empty
                                </p>
                                <p className="mt-2 text-sm text-olive-600">
                                    Browse merch and add something you like.
                                </p>
                                <Link
                                    href={route('merch.index')}
                                    onClick={() => setOpen(false)}
                                    className="mt-5 inline-flex min-h-11 items-center justify-center bg-olive-900 px-4 text-sm font-semibold text-white"
                                >
                                    Shop merch
                                </Link>
                            </div>
                        ) : (
                            <ul className="space-y-4">
                                {items.map((row) => {
                                    const key = lineKey(row);
                                    return (
                                        <li
                                            key={key}
                                            className="flex gap-3 border-b border-olive-200/80 pb-4"
                                        >
                                            <div className="h-20 w-16 shrink-0 overflow-hidden border border-olive-200 bg-white">
                                                {row.image ? (
                                                    <img
                                                        src={row.image}
                                                        alt=""
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : null}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-semibold text-olive-950">
                                                    {row.name}
                                                </p>
                                                {(row.color || row.size) && (
                                                    <p className="mt-0.5 text-xs text-olive-500">
                                                        {[row.color, row.size]
                                                            .filter(Boolean)
                                                            .join(' · ')}
                                                    </p>
                                                )}
                                                <p className="mt-1 text-sm tabular-nums text-olive-800">
                                                    {formatKes(row.price)}
                                                </p>
                                                <div className="mt-2 flex items-center gap-2">
                                                    <div className="inline-flex items-center border border-olive-300 bg-white">
                                                        <button
                                                            type="button"
                                                            className="h-9 w-9 text-olive-800"
                                                            onClick={() =>
                                                                updateQty(
                                                                    key,
                                                                    row.qty - 1,
                                                                )
                                                            }
                                                            aria-label="Decrease quantity"
                                                        >
                                                            −
                                                        </button>
                                                        <span className="min-w-8 text-center text-sm font-semibold tabular-nums text-olive-950">
                                                            {row.qty}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            className="h-9 w-9 text-olive-800"
                                                            onClick={() =>
                                                                updateQty(
                                                                    key,
                                                                    row.qty + 1,
                                                                )
                                                            }
                                                            aria-label="Increase quantity"
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeItem(key)
                                                        }
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-olive-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                                                        aria-label={`Remove ${row.name}`}
                                                    >
                                                        <Trash2 className="h-5 w-5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )
                    ) : null}

                    {step === 'checkout' ? (
                        <form
                            id="merch-checkout-form"
                            onSubmit={pay}
                            className="space-y-5"
                        >
                            <section className="overflow-hidden rounded-xl border border-olive-200 bg-white">
                                <div className="flex items-center justify-between gap-3 border-b border-olive-100 px-4 py-3">
                                    <h3 className="font-display text-base font-semibold text-olive-950">
                                        Your order
                                    </h3>
                                    <span className="rounded-full bg-olive-50 px-2.5 py-1 text-xs font-medium text-olive-700">
                                        {count} {count === 1 ? 'item' : 'items'}
                                    </span>
                                </div>
                                <ul className="divide-y divide-olive-100 px-4">
                                    {items.map((row) => (
                                        <li
                                            key={lineKey(row)}
                                            className="flex items-center gap-3 py-3"
                                        >
                                            <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-earth-sand">
                                                {row.image ? (
                                                    <img
                                                        src={row.image}
                                                        alt=""
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : null}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 text-sm font-semibold leading-snug text-olive-950">
                                                    {row.name}
                                                </p>
                                                {(row.color || row.size) && (
                                                    <p className="mt-0.5 truncate text-xs text-olive-500">
                                                        {[row.color, row.size]
                                                            .filter(Boolean)
                                                            .join(' · ')}
                                                    </p>
                                                )}
                                                <p className="mt-1 text-xs text-olive-600">
                                                    Qty {row.qty} ·{' '}
                                                    {formatKes(row.price)} each
                                                </p>
                                            </div>
                                            <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-olive-950">
                                                {formatKes(
                                                    row.price * row.qty,
                                                )}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                                <div className="flex items-center justify-between border-t border-olive-100 bg-[#f7f6f2] px-4 py-3">
                                    <span className="text-sm font-medium text-olive-700">
                                        Subtotal
                                    </span>
                                    <span className="text-sm font-semibold tabular-nums text-olive-950">
                                        {formatKes(subtotal)}
                                    </span>
                                </div>
                            </section>

                            <section className="space-y-3">
                                <div>
                                    <h3 className="font-display text-base font-semibold text-olive-950">
                                        Billing details
                                    </h3>
                                    <p className="mt-1 text-xs leading-relaxed text-olive-600">
                                        We’ll use these details to process your
                                        payment and contact you about your order.
                                    </p>
                                </div>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        Full name{' '}
                                        <span
                                            className="text-red-700"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </span>
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="name"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        M-Pesa phone{' '}
                                        <span
                                            className="text-red-700"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </span>
                                    <input
                                        type="tel"
                                        required
                                        value={phone}
                                        onChange={(e) =>
                                            setPhone(e.target.value)
                                        }
                                        placeholder="07XX XXX XXX"
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition placeholder:text-olive-400 focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="tel"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        Email{' '}
                                        <span className="font-normal text-olive-500">
                                            (optional)
                                        </span>
                                    </span>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="email"
                                    />
                                </label>
                            </section>

                            <section className="space-y-3">
                                <div>
                                    <h3 className="font-display text-base font-semibold text-olive-950">
                                        Shipping address
                                    </h3>
                                    <p className="mt-1 text-xs leading-relaxed text-olive-600">
                                        Choose from countries and territories
                                        worldwide.
                                    </p>
                                </div>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        Street address{' '}
                                        <span
                                            className="text-red-700"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </span>
                                    <input
                                        type="text"
                                        required
                                        value={addressLine1}
                                        onChange={(e) =>
                                            setAddressLine1(e.target.value)
                                        }
                                        placeholder="Street, building, or P.O. box"
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition placeholder:text-olive-400 focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="address-line1"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        Apartment, suite, unit{' '}
                                        <span className="font-normal text-olive-500">
                                            (optional)
                                        </span>
                                    </span>
                                    <input
                                        type="text"
                                        value={addressLine2}
                                        onChange={(e) =>
                                            setAddressLine2(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="address-line2"
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="block">
                                        <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                            City / town{' '}
                                            <span
                                                className="text-red-700"
                                                aria-hidden="true"
                                            >
                                                *
                                            </span>
                                        </span>
                                        <input
                                            type="text"
                                            required
                                            value={city}
                                            onChange={(e) =>
                                                setCity(e.target.value)
                                            }
                                            className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                            autoComplete="address-level2"
                                        />
                                    </label>
                                    <label className="block">
                                        <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                            State / region{' '}
                                            <span className="font-normal text-olive-500">
                                                (optional)
                                            </span>
                                        </span>
                                        <input
                                            type="text"
                                            value={region}
                                            onChange={(e) =>
                                                setRegion(e.target.value)
                                            }
                                            className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                            autoComplete="address-level1"
                                        />
                                    </label>
                                </div>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        Postal code{' '}
                                        <span className="font-normal text-olive-500">
                                            (optional)
                                        </span>
                                    </span>
                                    <input
                                        type="text"
                                        value={postalCode}
                                        onChange={(e) =>
                                            setPostalCode(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="postal-code"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-1.5 block text-sm font-medium text-olive-800">
                                        Country / region{' '}
                                        <span
                                            className="text-red-700"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </span>
                                    <select
                                        required
                                        value={countryCode}
                                        onChange={(e) =>
                                            setCountryCode(e.target.value)
                                        }
                                        className="w-full rounded-lg border border-olive-200 bg-white px-3.5 py-3 text-sm text-olive-900 outline-none transition focus:border-olive-500 focus:ring-2 focus:ring-olive-500/20"
                                        autoComplete="country"
                                    >
                                        <option value="">
                                            Select a country or region
                                        </option>
                                        {COUNTRIES.map((country) => (
                                            <option
                                                key={country.code}
                                                value={country.code}
                                            >
                                                {country.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </section>

                            <div className="flex items-start gap-3 rounded-xl border border-olive-200 bg-[#f7f6f2] p-3.5">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-100 text-olive-800">
                                    <Smartphone className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-olive-900">
                                        M-Pesa payment
                                    </p>
                                    <p className="mt-0.5 text-xs leading-relaxed text-olive-600">
                                        Approve the payment prompt sent to your
                                        phone.
                                    </p>
                                </div>
                            </div>

                            {error ? (
                                <p role="alert" className="text-sm text-red-700">
                                    {error}
                                </p>
                            ) : null}
                        </form>
                    ) : null}

                    {step === 'pending' ? (
                        <div className="py-8 text-center">
                            <div className="mx-auto h-10 w-10 animate-pulse rounded-full bg-mustard" />
                            <p className="mt-4 text-sm leading-relaxed text-earth-dusk">
                                {statusMessage}
                            </p>
                            {orderRef ? (
                                <p className="mt-2 text-xs text-olive-500">
                                    Order {orderRef}
                                </p>
                            ) : null}
                        </div>
                    ) : null}

                    {step === 'paid' ? (
                        <div className="py-8 text-center">
                            <p className="font-display text-xl font-semibold text-olive-950">
                                Thank you
                            </p>
                            <p className="mt-2 text-sm text-olive-700">
                                {statusMessage}
                            </p>
                            {orderRef ? (
                                <p className="mt-2 text-xs text-olive-500">
                                    Order {orderRef}
                                </p>
                            ) : null}
                        </div>
                    ) : null}
                </div>

                <div className="border-t border-olive-200 bg-white/80 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm">
                    {step === 'cart' || step === 'checkout' ? (
                        <div className="mb-3 flex items-center justify-between text-sm">
                            <span className="font-medium text-olive-600">
                                {step === 'checkout' ? 'Total to pay' : 'Subtotal'}
                            </span>
                            <span className="font-semibold tabular-nums text-olive-950">
                                {formatKes(subtotal)}
                            </span>
                        </div>
                    ) : null}

                    {step === 'cart' ? (
                        <button
                            type="button"
                            disabled={items.length === 0}
                            onClick={() => setStep('checkout')}
                            className="flex min-h-12 w-full items-center justify-center bg-mustard text-sm font-bold text-olive-950 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Checkout with M-Pesa
                        </button>
                    ) : null}

                    {step === 'checkout' ? (
                        <div className="flex flex-col gap-2">
                            <button
                                type="submit"
                                form="merch-checkout-form"
                                disabled={busy || items.length === 0}
                                className="flex min-h-12 w-full items-center justify-center bg-mustard text-sm font-bold text-olive-950 disabled:opacity-50"
                            >
                                {busy ? 'Sending prompt…' : `Pay ${formatKes(subtotal)}`}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setStep('cart');
                                    setError(null);
                                }}
                                className="min-h-11 text-sm font-semibold text-olive-700"
                            >
                                Back to cart
                            </button>
                        </div>
                    ) : null}

                    {step === 'pending' ? (
                        <button
                            type="button"
                            onClick={() => {
                                setStep('checkout');
                                setError(null);
                            }}
                            className="flex min-h-11 w-full items-center justify-center border border-olive-300 bg-white text-sm font-semibold text-olive-900"
                        >
                            Edit details
                        </button>
                    ) : null}

                    {step === 'paid' ? (
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="flex min-h-12 w-full items-center justify-center bg-olive-900 text-sm font-semibold text-white"
                        >
                            Keep shopping
                        </button>
                    ) : null}
                </div>
            </aside>
        </div>,
        document.body,
    );
}

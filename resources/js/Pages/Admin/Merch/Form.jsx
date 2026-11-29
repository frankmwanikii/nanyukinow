import AdminLayout from '@/Layouts/AdminLayout';
import {
    AdminButton,
    AdminInput,
    AdminSelect,
    AdminTextarea,
    FormPanel,
    StatusBadge,
} from '@/Components/Admin/ui';
import { useConfirm } from '@/Components/ConfirmDialog';
import UploadProgressBar from '@/Components/site/UploadProgressBar';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ExternalLink,
    Save,
    Trash2,
    Upload,
    X,
} from '@/Components/site/LucideCompat';
import axios from 'axios';
import { useRef, useState } from 'react';

async function uploadImage(file, uploadUrl, onProgress) {
    const csrf =
        document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') || '';
    const body = new FormData();
    body.append('image', file);

    const { data } = await axios.post(uploadUrl, body, {
        headers: {
            Accept: 'application/json',
            'X-CSRF-TOKEN': csrf,
            'X-Requested-With': 'XMLHttpRequest',
        },
        onUploadProgress: (event) => {
            if (!onProgress) return;
            if (!event.total) {
                onProgress(event.loaded > 0 ? 50 : 0);
                return;
            }
            onProgress(
                Math.max(
                    0,
                    Math.min(100, Math.round((event.loaded / event.total) * 100)),
                ),
            );
        },
    });

    return typeof data?.url === 'string' ? data.url.trim() : null;
}

function ImageField({ value, onChange, uploadUrl, error, label = 'Image' }) {
    const inputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [uploadError, setUploadError] = useState(null);

    const runUpload = async (file) => {
        if (!file || uploading || !uploadUrl) return;
        if (!String(file.type || '').startsWith('image/')) {
            setUploadError('Choose a JPG, PNG, or WebP image.');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setUploadError('Images must be 10MB or smaller.');
            return;
        }

        setUploadError(null);
        setUploading(true);
        setProgress(0);
        try {
            const url = await uploadImage(file, uploadUrl, setProgress);
            if (!url) {
                setUploadError('Could not upload that image. Try again.');
                return;
            }
            onChange(url);
        } catch (err) {
            setUploadError(
                err?.response?.data?.errors?.image?.[0] ||
                    err?.response?.data?.message ||
                    'Could not upload that image. Try again.',
            );
        } finally {
            setUploading(false);
            setProgress(0);
        }
    };

    return (
        <div className="space-y-3">
            <p className="text-sm font-medium text-olive-800 dark:text-olive-200">
                {label}
            </p>
            {value ? (
                <div className="relative overflow-hidden rounded-lg ring-1 ring-olive-200 dark:ring-olive-700">
                    <img
                        src={value}
                        alt=""
                        className="aspect-[4/5] w-full max-w-xs object-cover"
                    />
                    <button
                        type="button"
                        onClick={() => onChange('')}
                        className="absolute right-2 top-2 rounded-md bg-olive-950/80 p-1.5 text-white"
                        aria-label="Remove image"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
                <AdminButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploading}
                    onClick={() => inputRef.current?.click()}
                >
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading…' : value ? 'Replace' : 'Upload'}
                </AdminButton>
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) runUpload(file);
                    }}
                />
            </div>
            {uploading ? <UploadProgressBar progress={progress} /> : null}
            {(uploadError || error) && (
                <p className="text-sm text-red-600">{uploadError || error}</p>
            )}
        </div>
    );
}

function listToText(list = []) {
    return (list || []).join(', ');
}

function textToList(value = '') {
    return String(value)
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
}

export default function Form({
    product = null,
    categories = [],
    stockStatuses = [],
    uploadUrl,
}) {
    const { confirm, dialog } = useConfirm();
    const isEdit = Boolean(product?.id);

    const form = useForm({
        name: product?.name || '',
        slug: product?.slug || '',
        merch_category_id: product?.merch_category_id
            ? String(product.merch_category_id)
            : '',
        description: product?.description || '',
        price: product?.price ?? 0,
        compare_at_price: product?.compare_at_price ?? '',
        image_url: product?.image_url || '',
        gallery: Array.isArray(product?.gallery) ? product.gallery : [],
        colors: listToText(product?.colors),
        sizes: listToText(product?.sizes),
        stock_status: product?.stock_status || 'in_stock',
        is_published: Boolean(product?.is_published),
        is_featured: Boolean(product?.is_featured),
        sort_order: product?.sort_order ?? 0,
        buy_url: product?.buy_url || '',
        published_at: product?.published_at || '',
    });

    const { data, setData, processing, errors } = form;

    const submit = (e) => {
        e.preventDefault();
        const payload = {
            ...data,
            merch_category_id: data.merch_category_id
                ? Number(data.merch_category_id)
                : null,
            price: Number(data.price) || 0,
            compare_at_price:
                data.compare_at_price === '' || data.compare_at_price == null
                    ? null
                    : Number(data.compare_at_price),
            colors: textToList(data.colors),
            sizes: textToList(data.sizes),
            gallery: data.gallery,
            buy_url: data.buy_url || null,
            published_at: data.published_at || null,
        };

        if (isEdit) {
            form.transform(() => payload).put(
                route('admin.merch.update', product.id),
            );
        } else {
            form.transform(() => payload).post(route('admin.merch.store'));
        }
    };

    const remove = async () => {
        if (!isEdit) return;
        const ok = await confirm({
            title: 'Delete product?',
            message: `Delete “${product.name}”? This cannot be undone.`,
            confirmLabel: 'Delete',
        });
        if (!ok) return;
        router.delete(route('admin.merch.destroy', product.id));
    };

    return (
        <AdminLayout>
            <Head title={isEdit ? `Edit ${product.name}` : 'New merch product'} />
            {dialog}

            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <Link
                        href={route('admin.merch.index')}
                        className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-olive-600 hover:text-olive-900 dark:text-olive-300"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to merch
                    </Link>
                    <h1 className="font-display text-2xl font-semibold text-olive-950 dark:text-white">
                        {isEdit ? 'Edit product' : 'New product'}
                    </h1>
                    {isEdit ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <StatusBadge
                                status={
                                    data.is_published ? 'published' : 'draft'
                                }
                            />
                            {product.slug ? (
                                <a
                                    href={route('merch.show', product.slug)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-sm font-medium text-olive-600 hover:text-olive-900 dark:text-olive-300"
                                >
                                    View shop page
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                            ) : null}
                        </div>
                    ) : null}
                </div>
                {isEdit ? (
                    <AdminButton
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={remove}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                    </AdminButton>
                ) : null}
            </div>

            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div className="space-y-6">
                    <FormPanel title="Basics">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <AdminInput
                                label="Name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                error={errors.name}
                                required
                                className="sm:col-span-2"
                            />
                            <AdminInput
                                label="Slug"
                                value={data.slug}
                                onChange={(e) => setData('slug', e.target.value)}
                                error={errors.slug}
                                hint="Leave blank to generate from the name."
                            />
                            <AdminSelect
                                label="Category"
                                value={data.merch_category_id}
                                onChange={(e) =>
                                    setData('merch_category_id', e.target.value)
                                }
                                error={errors.merch_category_id}
                            >
                                <option value="">Select category</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </AdminSelect>
                            <AdminTextarea
                                label="Description"
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                error={errors.description}
                                rows={5}
                                className="sm:col-span-2"
                            />
                        </div>
                    </FormPanel>

                    <FormPanel title="Pricing and options">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <AdminInput
                                label="Price (KES)"
                                type="number"
                                min="0"
                                value={data.price}
                                onChange={(e) => setData('price', e.target.value)}
                                error={errors.price}
                                required
                            />
                            <AdminInput
                                label="Compare at price (KES)"
                                type="number"
                                min="0"
                                value={data.compare_at_price}
                                onChange={(e) =>
                                    setData('compare_at_price', e.target.value)
                                }
                                error={errors.compare_at_price}
                                hint="Optional. Shown as a strike-through price."
                            />
                            <AdminInput
                                label="Colors"
                                value={data.colors}
                                onChange={(e) => setData('colors', e.target.value)}
                                error={errors.colors}
                                hint="Comma-separated, e.g. Olive, Sand, Ink"
                            />
                            <AdminInput
                                label="Sizes"
                                value={data.sizes}
                                onChange={(e) => setData('sizes', e.target.value)}
                                error={errors.sizes}
                                hint="Comma-separated, e.g. S, M, L, XL"
                            />
                            <AdminSelect
                                label="Stock status"
                                value={data.stock_status}
                                onChange={(e) =>
                                    setData('stock_status', e.target.value)
                                }
                                error={errors.stock_status}
                            >
                                {stockStatuses.map((status) => (
                                    <option key={status.value} value={status.value}>
                                        {status.label}
                                    </option>
                                ))}
                            </AdminSelect>
                            <AdminInput
                                label="External buy URL"
                                value={data.buy_url}
                                onChange={(e) => setData('buy_url', e.target.value)}
                                error={errors.buy_url}
                                hint="Optional. If empty, shoppers use WhatsApp order."
                            />
                        </div>
                    </FormPanel>
                </div>

                <div className="space-y-6">
                    <FormPanel title="Media">
                        <ImageField
                            label="Cover image"
                            value={data.image_url}
                            uploadUrl={uploadUrl}
                            error={errors.image_url}
                            onChange={(url) => {
                                setData('image_url', url);
                                if (url && !data.gallery.includes(url)) {
                                    setData('gallery', [url, ...data.gallery]);
                                }
                            }}
                        />
                    </FormPanel>

                    <FormPanel title="Publishing">
                        <div className="space-y-4">
                            <AdminInput
                                label="Sort order"
                                type="number"
                                min="0"
                                value={data.sort_order}
                                onChange={(e) =>
                                    setData('sort_order', e.target.value)
                                }
                                error={errors.sort_order}
                            />
                            <AdminInput
                                label="Published at"
                                type="datetime-local"
                                value={data.published_at}
                                onChange={(e) =>
                                    setData('published_at', e.target.value)
                                }
                                error={errors.published_at}
                            />
                            <label className="flex items-center gap-2 text-sm text-olive-800 dark:text-olive-200">
                                <input
                                    type="checkbox"
                                    checked={data.is_published}
                                    onChange={(e) =>
                                        setData('is_published', e.target.checked)
                                    }
                                    className="rounded border-olive-300 text-olive-900 focus:ring-olive-700"
                                />
                                Published on the shop
                            </label>
                            <label className="flex items-center gap-2 text-sm text-olive-800 dark:text-olive-200">
                                <input
                                    type="checkbox"
                                    checked={data.is_featured}
                                    onChange={(e) =>
                                        setData('is_featured', e.target.checked)
                                    }
                                    className="rounded border-olive-300 text-olive-900 focus:ring-olive-700"
                                />
                                Featured
                            </label>
                            <AdminButton type="submit" disabled={processing}>
                                <Save className="h-4 w-4" />
                                {processing
                                    ? 'Saving…'
                                    : isEdit
                                      ? 'Save changes'
                                      : 'Create product'}
                            </AdminButton>
                        </div>
                    </FormPanel>
                </div>
            </form>
        </AdminLayout>
    );
}

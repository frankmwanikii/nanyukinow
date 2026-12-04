import AmenitiesPicker from './AmenitiesPicker';
import MediaAddDialog from './MediaAddDialog';
import ProductCategoryField from './ProductCategoryField';
import RichTextEditor from './RichTextEditor';
import { field, help, label } from './fieldStyles';
import {
    canUseEatDrinkFeature,
    eatDrinkMenuHelp,
    eatDrinkMenuImagesPerPage,
    eatDrinkMenuLimit,
    menuItemImages,
    normalizeTier,
    tierDisplayLabel,
} from '@/data/eatDrinkTierFeatures';
import {
    canUseStayFeature,
    coerceRoomTypes,
    roomTypeItemImages,
    stayRoomTypeHelp,
    stayRoomTypeImagesPerItem,
    stayRoomTypeLimit,
} from '@/data/stayTierFeatures';
import { PAYMENT_OPTIONS, POPULAR_ROOM_TYPES } from './categoryFieldConfig';
import ShoppingTierUpsell from './ShoppingTierUpsell';
import ServicesTierUpsell from './ServicesTierUpsell';
import EventsTierUpsell from './EventsTierUpsell';
import {
    canUseShoppingFeature,
    normalizeProductCurrency,
    PRODUCT_CURRENCIES,
    productItemImages,
    shoppingProductHelp,
    shoppingProductImagesPerItem,
    shoppingProductLimit,
} from '@/data/shoppingTierFeatures';
import {
    canUseServicesFeature,
    portfolioItemImages,
    serviceItemImages,
    servicesPortfolioHelp,
    servicesPortfolioImagesPerItem,
    servicesPortfolioLimit,
    servicesServiceHelp,
    servicesServiceImagesPerItem,
    servicesServiceLimit,
} from '@/data/servicesTierFeatures';
import { canUseEventsFeature } from '@/data/eventsTierFeatures';
import { canUseThingsToDoFeature } from '@/data/thingsToDoTierFeatures';
import {
    formatGigWhenLabel,
    WEEKDAYS,
} from '@/utils/eatDrinkDetails';
import { parseHourMinute } from '@/utils/time12';
import UploadProgressBar from '@/Components/site/UploadProgressBar';
import { uploadEditorMedia } from '@/utils/uploadEditorMedia';
import { useImagePasteTarget } from '@/utils/useImagePasteTarget';
import FieldLabel from './FieldLabel';
import FieldError from './FieldError';
import SuggestTagsPicker from './SuggestTagsPicker';
import { Link } from '@inertiajs/react';
import {
    ImagePlus,
    Images,
    Plus,
    Trash2,
    X,
} from '@/Components/site/LucideCompat';
import { motion, useReducedMotion } from 'framer-motion';
import { Component, useRef, useState } from 'react';

class SectionErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { failed: false };
    }

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        if (this.state.failed) {
            return (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                    This section hit a display error. Refresh the page and try
                    again — your other listing fields are still safe.
                </div>
            );
        }

        return this.props.children;
    }
}

function Section({ title, blurb, children }) {
    return (
        <div className="space-y-3 rounded-2xl border border-olive-200 bg-white p-4 sm:p-5 dark:border-olive-800 dark:bg-olive-950/60">
            <div>
                <h3 className="font-display text-base font-semibold text-olive-950 dark:text-white sm:text-lg">
                    {title}
                </h3>
                {blurb ? <p className={help}>{blurb}</p> : null}
            </div>
            {children}
        </div>
    );
}

function RowActions({ onRemove }) {
    return (
        <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 rounded-sm px-2 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            aria-label="Remove"
        >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
        </button>
    );
}

/** Coerce stored agenda times into HH:MM for <input type="time">. */
function toTimeInputValue(value) {
    const parsed = parseHourMinute(value);
    if (!parsed) {
        return '';
    }

    return `${String(parsed.hour).padStart(2, '0')}:${String(parsed.minute).padStart(2, '0')}`;
}

/**
 * Single room-type title: pick a popular option or type a custom name.
 */
function RoomTitleField({ value, onChange, options = POPULAR_ROOM_TYPES, id }) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const listId = `${id}-suggestions`;
    const query = value || '';

    const matches = (() => {
        const q = query.trim().toLowerCase();
        const pool = options.filter(Boolean);
        if (!q) return pool.slice(0, 10);
        return pool
            .filter((name) => name.toLowerCase().includes(q))
            .slice(0, 10);
    })();

    const exactMatch = options.some(
        (name) => name.toLowerCase() === query.trim().toLowerCase(),
    );

    return (
        <div ref={wrapRef} className="relative">
            <label className={label} htmlFor={id}>
                Room type title
            </label>
            <input
                id={id}
                className={field}
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                value={query}
                placeholder="Search popular types or type your own…"
                onChange={(e) => {
                    onChange(e.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => {
                    window.setTimeout(() => setOpen(false), 160);
                }}
                autoComplete="off"
            />
            {open && (matches.length > 0 || (query.trim() && !exactMatch)) ? (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-56 overflow-auto border border-olive-900/20 bg-white py-1.5 dark:border-olive-700 dark:bg-olive-900"
                >
                    {matches.map((name) => (
                        <li key={name} role="option">
                            <button
                                type="button"
                                className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-olive-900 transition hover:bg-mustard/20 dark:text-olive-50 dark:hover:bg-mustard/15"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                    onChange(name);
                                    setOpen(false);
                                }}
                            >
                                {name}
                            </button>
                        </li>
                    ))}
                    {query.trim() && !exactMatch ? (
                        <li role="option">
                            <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-olive-900 transition hover:bg-olive-50 dark:text-mustard dark:hover:bg-olive-800"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                    onChange(query.trim());
                                    setOpen(false);
                                }}
                            >
                                <Plus className="h-4 w-4 shrink-0" />
                                Add “{query.trim()}”
                            </button>
                        </li>
                    ) : null}
                </ul>
            ) : null}
            <p className={help}>Pick from popular types or add your own.</p>
        </div>
    );
}

/**
 * One sponsor row: logo on the left, name + logo URL on the right
 * (product-style URL row with input and Use URL side by side).
 */
function SponsorRowFields({
    id = 'sponsor',
    image,
    name = '',
    onChangeLogo,
    onChangeName,
    libraryRoute = null,
    uploadUrl = null,
}) {
    const inputRef = useRef(null);
    const uploadingRef = useRef(false);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState(null);
    const [imageUrl, setImageUrl] = useState('');
    const [imageUrlError, setImageUrlError] = useState(null);
    const fileInputId = `${id}-file`;
    const nameInputId = `${id}-name`;
    const urlInputId = `${id}-url`;

    const openFilePicker = () => {
        if (uploadingRef.current) return;
        inputRef.current?.click();
    };

    const pickFile = async (file) => {
        if (!file || uploadingRef.current) return;
        if (!file.type?.startsWith('image/')) {
            setError('Choose a JPG, PNG, WebP, or SVG image.');
            return;
        }
        setError(null);
        setImageUrlError(null);
        uploadingRef.current = true;
        setUploading(true);
        setUploadProgress(0);
        try {
            const url = await uploadEditorMedia(file, uploadUrl, {
                onProgress: setUploadProgress,
            });
            if (!url) {
                setError(
                    'Could not upload that image. Try a JPG, PNG, or WebP under 5MB.',
                );
                return;
            }
            onChangeLogo?.(url);
        } finally {
            uploadingRef.current = false;
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const onDropFiles = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (uploadingRef.current) return;
        const file = e.dataTransfer?.files?.[0];
        if (file) {
            void pickFile(file);
        }
    };

    const { hovered, pasteTargetProps } = useImagePasteTarget({
        disabled: uploading,
        multiple: false,
        onFiles: (file) => {
            void pickFile(file);
        },
    });

    const submitImageUrl = () => {
        if (uploadingRef.current) return;
        const next = String(imageUrl || '').trim();
        if (!next) {
            setImageUrlError('Paste an image URL.');
            return;
        }
        try {
            const parsed = new URL(next);
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                setImageUrlError('URL must start with http:// or https://');
                return;
            }
        } catch {
            setImageUrlError('That does not look like a valid URL.');
            return;
        }
        setImageUrlError(null);
        setError(null);
        onChangeLogo?.(next);
        setImageUrl('');
    };

    const dropzoneClassName = `flex aspect-square w-full flex-col items-center justify-center gap-2 border border-dashed border-olive-300 bg-white/80 px-2 text-center transition dark:border-olive-700 dark:bg-olive-950/80 ${
        uploading
            ? 'cursor-wait opacity-70'
            : 'cursor-pointer hover:border-mustard hover:bg-mustard/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-mustard dark:hover:border-mustard dark:hover:bg-mustard/10'
    } ${hovered ? 'ring-2 ring-mustard ring-offset-2' : ''}`;

    return (
        <>
            <div
                className="grid grid-cols-1 gap-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start"
                {...pasteTargetProps}
            >
                <div className="min-w-0 space-y-2">
                    <p className={label}>Logo</p>
                    <input
                        ref={inputRef}
                        id={fileInputId}
                        type="file"
                        accept="image/*"
                        disabled={uploading}
                        className="sr-only"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            void pickFile(file);
                        }}
                    />
                    {image ? (
                        <div className="overflow-hidden rounded-2xl border border-olive-200 bg-white dark:border-olive-700 dark:bg-olive-950/80">
                            <div className="relative aspect-square w-full bg-olive-50 dark:bg-olive-900">
                                <img
                                    src={image}
                                    alt=""
                                    className="h-full w-full object-contain p-2.5"
                                />
                                <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 bg-gradient-to-t from-black/55 to-transparent p-2 pt-6">
                                    <button
                                        type="button"
                                        disabled={uploading}
                                        onClick={openFilePicker}
                                        className="rounded-xl border border-white/30 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-olive-900 shadow-sm hover:bg-white disabled:opacity-60"
                                    >
                                        {uploading
                                            ? `${uploadProgress}%`
                                            : 'Replace'}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={uploading}
                                        onClick={() => onChangeLogo?.('')}
                                        className="rounded-sm bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-rose-700 shadow-sm hover:bg-white disabled:opacity-60"
                                    >
                                        Clear
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <button
                            type="button"
                            disabled={uploading}
                            onClick={openFilePicker}
                            onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                            }}
                            onDrop={onDropFiles}
                            className={dropzoneClassName}
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-olive-50 ring-1 ring-olive-100 dark:bg-olive-900 dark:ring-olive-700">
                                <ImagePlus className="h-5 w-5 text-olive-700 dark:text-olive-300" />
                            </span>
                            <span>
                                <span className="block text-xs font-semibold text-olive-950 dark:text-olive-50">
                                    {uploading
                                        ? `Uploading ${uploadProgress}%`
                                        : 'Add logo'}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-olive-500 dark:text-olive-400">
                                    {uploading
                                        ? 'Please wait'
                                        : 'Hover + paste, or click'}
                                </span>
                            </span>
                        </button>
                    )}
                    {libraryRoute ? (
                        <button
                            type="button"
                            disabled={uploading}
                            onClick={() => setLibraryOpen(true)}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-sm border border-olive-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-olive-800 transition hover:border-mustard disabled:opacity-60 dark:border-olive-700 dark:bg-olive-900 dark:text-olive-100"
                        >
                            <Images className="h-3.5 w-3.5" />
                            Gallery
                        </button>
                    ) : null}
                </div>

                <div className="min-w-0 space-y-3">
                    <div>
                        <label className={label} htmlFor={nameInputId}>
                            Name
                        </label>
                        <input
                            id={nameInputId}
                            className={field}
                            value={name}
                            onChange={(e) => onChangeName?.(e.target.value)}
                            placeholder="Sponsor name"
                            autoComplete="off"
                        />
                    </div>

                    <div>
                        <label className={label} htmlFor={urlInputId}>
                            Logo URL (optional)
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                                id={urlInputId}
                                type="url"
                                className={field}
                                value={imageUrl}
                                disabled={uploading}
                                onChange={(e) => {
                                    setImageUrl(e.target.value);
                                    setImageUrlError(null);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        submitImageUrl();
                                    }
                                }}
                                placeholder="https://…/logo.png"
                            />
                            <button
                                type="button"
                                disabled={uploading}
                                onClick={submitImageUrl}
                                className="inline-flex shrink-0 items-center justify-center rounded-sm bg-olive-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-olive-800 disabled:opacity-60"
                            >
                                Use URL
                            </button>
                        </div>
                        {imageUrlError ? (
                            <p className="mt-1.5 text-sm text-rose-600">
                                {imageUrlError}
                            </p>
                        ) : (
                            <p className={help}>
                                Paste a direct image link if you already host
                                the logo online.
                            </p>
                        )}
                    </div>

                    {error ? (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
                            {error}
                        </p>
                    ) : null}

                    {uploading ? (
                        <UploadProgressBar
                            value={uploadProgress}
                            label="Uploading logo…"
                        />
                    ) : null}
                </div>
            </div>

            {libraryOpen && libraryRoute ? (
                <MediaAddDialog
                    open
                    onClose={() => setLibraryOpen(false)}
                    libraryRoute={libraryRoute}
                    initialPanel="library"
                    remaining={1}
                    target="sponsor"
                    onUpload={() => {
                        setLibraryOpen(false);
                        openFilePicker();
                    }}
                    onPasteFiles={(files) => {
                        const file = files?.[0];
                        if (file) {
                            void pickFile(file);
                        }
                    }}
                    onPickUrls={(urls) => {
                        if (urls?.[0]) {
                            onChangeLogo?.(urls[0]);
                        }
                        setLibraryOpen(false);
                    }}
                />
            ) : null}
        </>
    );
}

function ImageDropzonePick({
    image,
    onClear,
    onFiles,
    onPickClick = null,
    remainingLabel = 'multi-select supported',
    inputId,
    multiple = true,
    disabled = false,
    busyLabel = 'Uploading…',
}) {
    const onDropFiles = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        const files = e.dataTransfer?.files;
        if (files?.length) {
            onFiles?.(files);
        }
    };

    const { hovered, pasteTargetProps } = useImagePasteTarget({
        disabled,
        multiple,
        onFiles: (files) => {
            if (multiple) {
                onFiles?.(Array.isArray(files) ? files : [files]);
            } else {
                onFiles?.(Array.isArray(files) ? files.slice(0, 1) : [files]);
            }
        },
    });

    // When onPickClick is set, the parent owns the file input (avoids dual
    // inputs + label/htmlFor double-open bugs while an upload is in flight).
    const ownsInput = !onPickClick;
    const fileInput = ownsInput ? (
        <input
            id={inputId}
            type="file"
            accept="image/*"
            multiple={multiple}
            disabled={disabled}
            className="sr-only"
            onChange={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const files = Array.from(e.target.files || []);
                e.target.value = '';
                if (files.length) {
                    onFiles?.(files);
                }
            }}
        />
    ) : null;

    if (image) {
        return (
            <div className="overflow-hidden rounded-2xl border border-olive-200 bg-white dark:border-olive-700 dark:bg-olive-950/80">
                {fileInput}
                <div className="relative aspect-[4/3] w-full bg-olive-50 dark:bg-olive-900">
                    <img
                        src={image}
                        alt=""
                        className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 bg-gradient-to-t from-black/55 to-transparent p-3 pt-8">
                        {onPickClick ? (
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={onPickClick}
                                className="rounded-xl border border-white/30 bg-white/95 px-3 py-1.5 text-xs font-semibold text-olive-900 shadow-sm hover:bg-white disabled:opacity-60"
                            >
                                {disabled ? busyLabel : 'Replace image'}
                            </button>
                        ) : (
                            <label
                                htmlFor={inputId}
                                className={`rounded-xl border border-white/30 bg-white/95 px-3 py-1.5 text-xs font-semibold text-olive-900 shadow-sm hover:bg-white ${
                                    disabled
                                        ? 'pointer-events-none opacity-60'
                                        : 'cursor-pointer'
                                }`}
                            >
                                {disabled ? busyLabel : 'Replace image'}
                            </label>
                        )}
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={onClear}
                            className="rounded-sm bg-white/90 px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-sm hover:bg-white disabled:opacity-60"
                        >
                            Clear
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const shellClassName = `flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-olive-300 bg-white/80 px-4 py-10 text-center transition dark:border-olive-700 dark:bg-olive-950/80 ${
        disabled
            ? 'cursor-wait opacity-70'
            : 'cursor-pointer hover:border-mustard hover:bg-mustard/5 dark:hover:border-mustard dark:hover:bg-mustard/10'
    } ${hovered ? 'ring-2 ring-mustard ring-offset-2' : ''}`;

    const body = (
        <>
            {fileInput}
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-olive-50 ring-1 ring-olive-100 dark:bg-olive-900 dark:ring-olive-700">
                <ImagePlus className="h-6 w-6 text-olive-700 dark:text-olive-300" />
            </span>
            <span>
                <span className="block text-sm font-semibold text-olive-950 dark:text-olive-50">
                    {disabled ? busyLabel : 'Drop images here'}
                </span>
                <span className="mt-1 block text-xs text-olive-500">
                    {disabled
                        ? 'Please wait'
                        : `Hover + paste, or click · ${remainingLabel}`}
                </span>
            </span>
        </>
    );

    if (onPickClick) {
        return (
            <button
                type="button"
                disabled={disabled}
                onClick={onPickClick}
                onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                }}
                onDrop={onDropFiles}
                {...pasteTargetProps}
                className={shellClassName}
            >
                {body}
            </button>
        );
    }

    return (
        <label
            htmlFor={disabled ? undefined : inputId}
            onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
            }}
            onDrop={onDropFiles}
            {...pasteTargetProps}
            className={shellClassName}
        >
            {body}
        </label>
    );
}

function imageListKeys(list) {
    const seen = new Map();
    return list.map((src) => {
        const count = seen.get(src) || 0;
        seen.set(src, count + 1);
        return count === 0 ? src : `${src}__${count}`;
    });
}

function MenuImagesEditor({
    images = [],
    inputId,
    maxImages,
    onChange,
    libraryRoute = null,
    uploadUrl = null,
}) {
    const reduceMotion = useReducedMotion();
    const unlimited = maxImages == null;
    const safeMax = unlimited
        ? Number.POSITIVE_INFINITY
        : Math.max(1, Number(maxImages) || 1);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadLabel, setUploadLabel] = useState('Uploading…');
    const [imageUrl, setImageUrl] = useState('');
    const [imageUrlError, setImageUrlError] = useState(null);
    const [activeIndex, setActiveIndex] = useState(null);
    const [ghost, setGhost] = useState(null);
    const fileInputRef = useRef(null);
    const imagesRef = useRef(images);
    const uploadingRef = useRef(false);
    const dragRef = useRef(null);
    const urlInputId = `${inputId}-url`;
    const imageKeys = imageListKeys(Array.isArray(images) ? images : []);

    imagesRef.current = Array.isArray(images) ? images : [];

    const remaining = unlimited
        ? Number.POSITIVE_INFINITY
        : Math.max(0, safeMax - imagesRef.current.length);
    const atLimit = !unlimited && remaining <= 0;
    const isReordering = activeIndex != null;

    const addFiles = async (fileList) => {
        if (uploadingRef.current) {
            return;
        }

        const files = Array.from(fileList || []).filter((f) =>
            f.type?.startsWith('image/'),
        );
        if (!files.length) {
            setUploadError('Choose a JPG, PNG, or WebP image.');
            return;
        }

        const current = imagesRef.current;
        const slots = unlimited
            ? Number.POSITIVE_INFINITY
            : Math.max(0, safeMax - current.length);
        if (!unlimited && slots <= 0) {
            setUploadError(`This set already has ${safeMax} images.`);
            return;
        }

        setUploadError(null);
        uploadingRef.current = true;
        setUploading(true);
        setUploadProgress(0);
        const chosen = files.slice(0, slots);
        const urls = [];
        try {
            for (let i = 0; i < chosen.length; i += 1) {
                const file = chosen[i];
                setUploadLabel(
                    chosen.length > 1
                        ? `Uploading ${i + 1} of ${chosen.length}…`
                        : 'Uploading image…',
                );
                const url = await uploadEditorMedia(file, uploadUrl, {
                    onProgress: (pct) => {
                        const base = (i / chosen.length) * 100;
                        const slice = pct / chosen.length;
                        setUploadProgress(Math.round(base + slice));
                    },
                });
                if (url) {
                    urls.push(url);
                }
            }
            setUploadProgress(100);
        } finally {
            uploadingRef.current = false;
            setUploading(false);
            setUploadProgress(0);
        }
        if (!urls.length) {
            setUploadError(
                'Could not upload that image. Try a JPG, PNG, or WebP under 5MB.',
            );
            return;
        }
        if (urls.length < chosen.length) {
            setUploadError(
                `Uploaded ${urls.length} of ${chosen.length} images. Retry the rest.`,
            );
        }
        const latest = imagesRef.current;
        onChange(
            unlimited
                ? [...latest, ...urls]
                : [...latest, ...urls].slice(0, safeMax),
        );
    };

    const addUrls = (urls) => {
        if (!urls?.length || uploadingRef.current) return;
        const current = imagesRef.current;
        const slots = unlimited
            ? Number.POSITIVE_INFINITY
            : Math.max(0, safeMax - current.length);
        if (!unlimited && slots <= 0) return;
        setUploadError(null);
        setImageUrlError(null);
        onChange(
            unlimited
                ? [...current, ...urls]
                : [...current, ...urls].slice(0, safeMax),
        );
    };

    const parseImageUrl = (raw) => {
        const value = (raw || '').trim();
        if (!value) {
            setImageUrlError('Paste an image URL.');
            return null;
        }
        try {
            const parsed = new URL(value);
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                setImageUrlError('URL must start with http:// or https://');
                return null;
            }
        } catch {
            setImageUrlError('That does not look like a valid URL.');
            return null;
        }
        setImageUrlError(null);
        return value;
    };

    const submitImageUrl = () => {
        if (uploadingRef.current) return;
        const current = imagesRef.current;
        if (!unlimited && current.length >= safeMax) {
            setImageUrlError(`This set already has ${safeMax} images.`);
            return;
        }
        const raw = parseImageUrl(imageUrl);
        if (!raw) return;
        addUrls([raw]);
        setImageUrl('');
    };

    const removeAt = (index) => {
        if (uploadingRef.current) return;
        onChange(imagesRef.current.filter((_, i) => i !== index));
    };

    const moveImage = (from, to) => {
        if (uploadingRef.current) return;
        if (
            from === to ||
            from < 0 ||
            to < 0 ||
            from >= imagesRef.current.length ||
            to >= imagesRef.current.length
        ) {
            return;
        }
        const next = [...imagesRef.current];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        imagesRef.current = next;
        onChange(next);
    };

    const endDrag = () => {
        dragRef.current = null;
        setActiveIndex(null);
        setGhost(null);
    };

    const onCardPointerDown = (event, index) => {
        if (uploading || event.button !== 0) {
            return;
        }
        if (event.target.closest?.('button')) {
            return;
        }
        const card = event.currentTarget;
        dragRef.current = {
            pointerId: event.pointerId,
            from: index,
            startX: event.clientX,
            startY: event.clientY,
            moved: false,
            width: card.offsetWidth,
            height: card.offsetHeight,
            src: imagesRef.current[index],
        };
        card.setPointerCapture?.(event.pointerId);
    };

    const onCardPointerMove = (event) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 8) {
            return;
        }

        if (!drag.moved) {
            drag.moved = true;
            setActiveIndex(drag.from);
        }

        setGhost({
            src: drag.src,
            x: event.clientX,
            y: event.clientY,
            w: drag.width,
            h: drag.height,
        });

        const stack = document.elementsFromPoint(event.clientX, event.clientY);
        const target = stack.find((node) =>
            node instanceof Element
                ? node.hasAttribute('data-image-index')
                : false,
        );
        if (!target) {
            return;
        }
        const to = Number.parseInt(target.getAttribute('data-image-index'), 10);
        if (!Number.isFinite(to) || to === drag.from) {
            return;
        }
        moveImage(drag.from, to);
        drag.from = to;
        setActiveIndex(to);
    };

    const onCardPointerUp = (event) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }
        endDrag();
    };

    const openFilePicker = () => {
        if (uploadingRef.current || atLimit) return;
        fileInputRef.current?.click();
    };

    const openAdd = () => {
        if (uploadingRef.current || atLimit) return;
        if (libraryRoute) {
            setLibraryOpen(true);
            return;
        }
        openFilePicker();
    };

    const { hovered: pasteHovered, pasteTargetProps } = useImagePasteTarget({
        // Empty state uses ImageDropzonePick paste. This covers "Add more".
        disabled:
            uploading || atLimit || libraryOpen || images.length === 0,
        multiple: true,
        onFiles: (files) => {
            void addFiles(Array.isArray(files) ? files : [files]);
        },
    });

    return (
        <div className="space-y-3">
            {/* Single file input for dropzone, Add more, and MediaAddDialog. */}
            <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                className="hidden"
                onChange={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const files = Array.from(e.target.files || []);
                    e.target.value = '';
                    if (files.length) {
                        void addFiles(files);
                    }
                }}
            />

            {libraryOpen && libraryRoute ? (
                <MediaAddDialog
                    open
                    onClose={() => setLibraryOpen(false)}
                    libraryRoute={libraryRoute}
                    initialPanel="menu"
                    remaining={remaining}
                    target="gallery"
                    onUpload={openFilePicker}
                    onPasteFiles={(files) => {
                        if (files?.length) {
                            void addFiles(files);
                        }
                    }}
                    onPickUrls={(urls) => {
                        addUrls(urls);
                        setLibraryOpen(false);
                    }}
                />
            ) : (
                <>
                    {libraryRoute && !atLimit ? (
                        <div className="flex flex-wrap justify-end gap-2">
                            <button
                                type="button"
                                disabled={uploading}
                                onClick={() => setLibraryOpen(true)}
                                className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-olive-800 disabled:opacity-60"
                            >
                                <Images className="h-3.5 w-3.5" />
                                Open gallery
                            </button>
                        </div>
                    ) : null}

                    {images.length ? (
                        <div
                            className={`space-y-2 rounded-xl ${
                                pasteHovered
                                    ? 'ring-2 ring-mustard ring-offset-2'
                                    : ''
                            }`}
                            {...pasteTargetProps}
                        >
                            {images.length > 1 ? (
                                <p className={help}>
                                    Drag photos to reorder. Other photos slide
                                    to make room. The first photo is the cover.
                                </p>
                            ) : null}
                            <ul
                                className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${
                                    isReordering ? 'select-none' : ''
                                }`}
                            >
                                {images.map((src, index) => {
                                    const isDragging = activeIndex === index;
                                    return (
                                        <motion.li
                                            key={imageKeys[index]}
                                            layout={
                                                reduceMotion ? false : 'position'
                                            }
                                            transition={
                                                reduceMotion
                                                    ? { duration: 0 }
                                                    : {
                                                          type: 'spring',
                                                          stiffness: 420,
                                                          damping: 34,
                                                          mass: 0.7,
                                                      }
                                            }
                                            data-image-index={index}
                                            onPointerDown={(event) =>
                                                onCardPointerDown(event, index)
                                            }
                                            onPointerMove={onCardPointerMove}
                                            onPointerUp={onCardPointerUp}
                                            onPointerCancel={onCardPointerUp}
                                            className={`group relative overflow-hidden rounded-xl bg-olive-100 touch-none ${
                                                uploading
                                                    ? ''
                                                    : 'cursor-grab active:cursor-grabbing'
                                            } ${
                                                isDragging
                                                    ? 'z-10 opacity-35 ring-2 ring-mustard/80'
                                                    : ''
                                            }`}
                                        >
                                            <img
                                                src={src}
                                                alt=""
                                                draggable={false}
                                                className="pointer-events-none aspect-[3/4] w-full object-cover"
                                            />
                                            <button
                                                type="button"
                                                disabled={uploading || isReordering}
                                                onClick={() => removeAt(index)}
                                                onPointerDown={(e) =>
                                                    e.stopPropagation()
                                                }
                                                className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-sm bg-white/95 text-rose-700 shadow-sm disabled:opacity-60"
                                                aria-label={`Remove image ${index + 1}`}
                                            >
                                                <X
                                                    className="h-3.5 w-3.5"
                                                    strokeWidth={2.5}
                                                />
                                            </button>
                                            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-2 py-1.5 text-[10px] font-semibold text-white">
                                                {index + 1} / {images.length}
                                                {index === 0
                                                    ? ' · cover'
                                                    : ''}
                                            </span>
                                        </motion.li>
                                    );
                                })}
                                {!atLimit ? (
                                    <li>
                                        <button
                                            type="button"
                                            disabled={uploading || isReordering}
                                            onClick={openAdd}
                                            className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 rounded-sm border border-dashed border-olive-300 bg-white/70 text-olive-600 transition hover:border-mustard hover:bg-mustard/5 disabled:cursor-wait disabled:opacity-60"
                                        >
                                            <ImagePlus className="h-5 w-5" />
                                            <span className="text-[11px] font-semibold">
                                                {uploading
                                                    ? `${uploadProgress}%`
                                                    : 'Add more'}
                                            </span>
                                            <span className="text-[10px] text-olive-500">
                                                {unlimited
                                                    ? `${images.length} added`
                                                    : `${images.length}/${safeMax}`}
                                            </span>
                                            <span className="px-2 text-center text-[10px] text-olive-400">
                                                Hover + paste, or click
                                            </span>
                                        </button>
                                    </li>
                                ) : null}
                            </ul>
                            {ghost ? (
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none fixed z-[2200] overflow-hidden rounded-xl shadow-lift ring-2 ring-mustard/50"
                                    style={{
                                        left: ghost.x,
                                        top: ghost.y,
                                        width: ghost.w,
                                        height: ghost.h,
                                        transform:
                                            'translate(-50%, -50%) rotate(2deg) scale(1.04)',
                                    }}
                                >
                                    <img
                                        src={ghost.src}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <ImageDropzonePick
                                inputId={inputId}
                                image=""
                                remainingLabel={
                                    unlimited
                                        ? 'add as many as you need'
                                        : safeMax === 1
                                          ? '1 image'
                                          : `up to ${safeMax} images`
                                }
                                disabled={uploading}
                                onPickClick={openFilePicker}
                                onFiles={(files) => void addFiles(files)}
                                onClear={() => {}}
                            />
                            {libraryRoute ? (
                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={() => setLibraryOpen(true)}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-sm border border-olive-200 bg-white px-3 py-2 text-xs font-semibold text-olive-800 transition hover:border-mustard disabled:opacity-60 dark:border-olive-700 dark:bg-olive-900 dark:text-olive-100"
                                >
                                    <Images className="h-3.5 w-3.5" />
                                    Or grab from gallery
                                </button>
                            ) : null}
                        </div>
                    )}

                    {!atLimit ? (
                        <div>
                            <label className={label} htmlFor={urlInputId}>
                                Image URL (optional)
                            </label>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <input
                                    id={urlInputId}
                                    type="url"
                                    className={field}
                                    value={imageUrl}
                                    disabled={uploading}
                                    onChange={(e) => {
                                        setImageUrl(e.target.value);
                                        setImageUrlError(null);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            submitImageUrl();
                                        }
                                    }}
                                    placeholder="https://…/photo.jpg"
                                />
                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={submitImageUrl}
                                    className="inline-flex shrink-0 items-center justify-center rounded-sm bg-olive-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-olive-800 disabled:opacity-60"
                                >
                                    Add URL
                                </button>
                            </div>
                            {imageUrlError ? (
                                <p className="mt-1.5 text-sm text-rose-600">
                                    {imageUrlError}
                                </p>
                            ) : (
                                <p className={help}>
                                    Paste a direct image link if you already
                                    host the photo online.
                                </p>
                            )}
                        </div>
                    ) : null}
                </>
            )}

            {uploading ? (
                <UploadProgressBar
                    value={uploadProgress}
                    label={uploadLabel}
                />
            ) : null}

            {uploadError ? (
                <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
                    {uploadError}
                </p>
            ) : null}

            {!libraryOpen && !unlimited && atLimit ? (
                <p className={help}>
                    This set is at the {safeMax}-image limit.
                </p>
            ) : null}
        </div>
    );
}

/**
 * Category-specific extras that appear on the public listing page
 * (menus, agenda, sponsors, schedule, products).
 */
export default function CategoryExtrasEditor({
    categoryKey,
    details = {},
    onDetailsChange,
    libraryRoute = null,
    uploadUrl = null,
    amenityStoreUrl = null,
    productCategoryStoreUrl = null,
    tier = 'free',
    isAdmin = false,
    amenityOptions = [],
    onAmenityCreated,
    productCategories = [],
    onProductCategoryCreated,
    portfolioCategories = [],
    onPortfolioCategoryCreated,
    errors = {},
}) {
    // Functional merges so concurrent image uploads (host + room types, or
    // two room rows) do not overwrite each other via a stale details snapshot.
    const setList = (key, next) => {
        onDetailsChange((prev) => ({ ...(prev || {}), [key]: next }));
    };

    const updateItem = (key, index, patch) => {
        onDetailsChange((prev) => {
            const base = prev || {};
            const list = Array.isArray(base[key]) ? [...base[key]] : [];
            list[index] = { ...list[index], ...patch };
            return { ...base, [key]: list };
        });
    };

    const updateGig = (index, patch) => {
        onDetailsChange((prev) => {
            const base = prev || {};
            const list = Array.isArray(base.event_schedule)
                ? [...base.event_schedule]
                : [];
            const next = { ...list[index], ...patch };
            next.label = formatGigWhenLabel(next);
            list[index] = next;
            return { ...base, event_schedule: list };
        });
    };

    const removeItem = (key, index) => {
        onDetailsChange((prev) => {
            const base = prev || {};
            const list = Array.isArray(base[key]) ? [...base[key]] : [];
            list.splice(index, 1);
            return { ...base, [key]: list };
        });
    };

    const addItem = (key, blank) => {
        onDetailsChange((prev) => {
            const base = prev || {};
            const list = Array.isArray(base[key]) ? [...base[key]] : [];
            return { ...base, [key]: [...list, blank] };
        });
    };

    const patchRoomType = (index, patch) => {
        onDetailsChange((prev) => {
            const base = prev || {};
            const next = coerceRoomTypes(base.room_types);
            next[index] = { ...next[index], ...patch };
            return { ...base, room_types: next };
        });
    };

    const removeRoomType = (index) => {
        onDetailsChange((prev) => {
            const base = prev || {};
            const next = coerceRoomTypes(base.room_types);
            next.splice(index, 1);
            return { ...base, room_types: next };
        });
    };

    const addRoomType = () => {
        onDetailsChange((prev) => {
            const base = prev || {};
            return {
                ...base,
                room_types: [
                    ...coerceRoomTypes(base.room_types),
                    {
                        title: '',
                        price: '',
                        description: '',
                        images: [],
                        amenities: [],
                    },
                ],
            };
        });
    };

    const menus = Array.isArray(details.menus) ? details.menus : [];
    const roomTypes =
        categoryKey === 'stay' ? coerceRoomTypes(details.room_types) : [];
    const deals = Array.isArray(details.deals) ? details.deals : [];
    const agenda = Array.isArray(details.agenda) ? details.agenda : [];
    const sponsors = Array.isArray(details.sponsors) ? details.sponsors : [];
    const schedule = Array.isArray(details.event_schedule)
        ? details.event_schedule
        : [];
    const products = Array.isArray(details.products) ? details.products : [];
    const pricedServices = Array.isArray(details.services)
        ? details.services
        : [];
    const showMenus =
        categoryKey !== 'eatDrink' ||
        isAdmin ||
        canUseEatDrinkFeature(tier, 'menus');
    const showDeals =
        categoryKey === 'eatDrink' &&
        (isAdmin || canUseEatDrinkFeature(tier, 'deals'));
    const showLiveMusic =
        categoryKey === 'eatDrink' &&
        (isAdmin || canUseEatDrinkFeature(tier, 'live_music'));
    const showStayRoomTypes = categoryKey === 'stay';
    const showStayOffers =
        categoryKey === 'stay' && canUseStayFeature(tier, 'seasonal_offers');
    const roomTypeLimit = showStayRoomTypes ? stayRoomTypeLimit(tier) : null;
    const imagesPerRoomType = showStayRoomTypes
        ? stayRoomTypeImagesPerItem(tier)
        : 3;
    const roomTypeRemaining =
        roomTypeLimit == null
            ? 0
            : Math.max(0, roomTypeLimit - roomTypes.length);
    const atRoomTypeLimit =
        roomTypeLimit != null && roomTypeRemaining <= 0;
    const showShoppingProducts =
        categoryKey === 'shopping' && canUseShoppingFeature(tier, 'products');
    const showShoppingOffers =
        categoryKey === 'shopping' && canUseShoppingFeature(tier, 'deals');
    const showServicesList =
        categoryKey === 'services' && canUseServicesFeature(tier, 'services');
    const showServicesPortfolio =
        categoryKey === 'services' && canUseServicesFeature(tier, 'portfolio');
    const showServicesOffers =
        categoryKey === 'services' && canUseServicesFeature(tier, 'deals');
    const showThingsToDoOffers =
        categoryKey === 'thingsToDo' && canUseThingsToDoFeature(tier, 'deals');
    const showEventAgenda =
        categoryKey === 'events' &&
        (canUseEventsFeature(tier, 'agenda') ||
            canUseEventsFeature(tier, 'event_schedule'));
    const showEventSponsors =
        categoryKey === 'events' && canUseEventsFeature(tier, 'sponsors');
    const showEventPayments =
        categoryKey === 'events' && canUseEventsFeature(tier, 'payments');
    const setDetail = (key, value) => {
        onDetailsChange((prev) => ({ ...(prev || {}), [key]: value }));
    };
    const shoppingProductCap =
        categoryKey === 'shopping' ? shoppingProductLimit(tier) : null;
    const shoppingProductsRemaining =
        shoppingProductCap == null
            ? 0
            : Math.max(0, shoppingProductCap - products.length);
    const atShoppingProductLimit =
        shoppingProductCap != null && shoppingProductsRemaining <= 0;
    const shoppingImagesPerProduct =
        categoryKey === 'shopping'
            ? shoppingProductImagesPerItem(tier)
            : null;
    const imagesPerProduct =
        categoryKey === 'shopping'
            ? shoppingImagesPerProduct == null
                ? null
                : Math.max(1, shoppingImagesPerProduct)
            : 5;
    const servicesCap =
        categoryKey === 'services' ? servicesServiceLimit(tier) : null;
    const servicesRemaining =
        servicesCap == null
            ? 0
            : Math.max(0, servicesCap - pricedServices.length);
    const atServicesLimit =
        servicesCap != null && servicesRemaining <= 0;
    const servicesImagesPerItem =
        categoryKey === 'services'
            ? servicesServiceImagesPerItem(tier)
            : null;
    const imagesPerService =
        categoryKey === 'services'
            ? servicesImagesPerItem == null
                ? null
                : Math.max(1, servicesImagesPerItem)
            : 5;
    const portfolio = Array.isArray(details.portfolio) ? details.portfolio : [];
    const portfolioCap =
        categoryKey === 'services' ? servicesPortfolioLimit(tier) : null;
    const portfolioRemaining =
        portfolioCap == null
            ? 0
            : Math.max(0, portfolioCap - portfolio.length);
    const atPortfolioLimit =
        portfolioCap != null && portfolioRemaining <= 0;
    const portfolioImagesPerItem =
        categoryKey === 'services'
            ? servicesPortfolioImagesPerItem(tier)
            : null;
    const imagesPerPortfolio =
        categoryKey === 'services'
            ? portfolioImagesPerItem == null
                ? null
                : Math.max(1, portfolioImagesPerItem)
            : 1;
    // Admins can edit menus even on Free listings; use Standard caps unless Premium.
    const menuTier =
        categoryKey === 'eatDrink' && isAdmin && !canUseEatDrinkFeature(tier, 'menus')
            ? 'featured'
            : tier;
    const menuLimit =
        categoryKey === 'eatDrink' ? eatDrinkMenuLimit(menuTier) : null;
    const imagesPerMenu =
        categoryKey === 'eatDrink' ? eatDrinkMenuImagesPerPage(menuTier) : 5;
    const menuRemaining =
        menuLimit == null ? 0 : Math.max(0, menuLimit - menus.length);
    const atMenuLimit = menuLimit != null && menuRemaining <= 0;

    return (
        <SectionErrorBoundary>
        <div className="space-y-5">
            {categoryKey === 'eatDrink' ? (
                <>
                {showMenus ? (
                <Section
                    title="Menus"
                    blurb={eatDrinkMenuHelp(menuTier)}
                >
                    <ul className="space-y-4">
                        {menus.map((item, index) => (
                            <li
                                key={`menu-${index}`}
                                className="space-y-3 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Menu {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('menus', index)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={label}>Title</label>
                                    <input
                                        className={field}
                                        value={item.title || ''}
                                        onChange={(e) =>
                                            updateItem('menus', index, {
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. Lunch menu"
                                    />
                                </div>
                                <div>
                                    <p className={label}>Menu images</p>
                                    <MenuImagesEditor
                                        inputId={`menu-images-${index}`}
                                        images={menuItemImages(item)}
                                        maxImages={imagesPerMenu}
                                        libraryRoute={libraryRoute}
                                        uploadUrl={uploadUrl}
                                        onChange={(nextImages) =>
                                            updateItem('menus', index, {
                                                images: nextImages,
                                                image: '',
                                            })
                                        }
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    {atMenuLimit ? (
                        <p className={help}>
                            {normalizeTier(menuTier) === 'premium' ? (
                                <>
                                    You’ve reached the Premium limit of{' '}
                                    {menuLimit} menu pages.
                                </>
                            ) : isAdmin ? (
                                <>
                                    You’ve reached the{' '}
                                    {tierDisplayLabel(menuTier)} limit of{' '}
                                    {menuLimit} menu pages. Set plan tier to
                                    Premium for up to{' '}
                                    {eatDrinkMenuLimit('premium')} menu pages.
                                </>
                            ) : (
                                <>
                                    You’ve reached the{' '}
                                    {tierDisplayLabel(menuTier)} limit of{' '}
                                    {menuLimit} menu pages.{' '}
                                    <Link
                                        href={route('account.upgrade')}
                                        className="font-semibold text-olive-900 underline decoration-mustard/70 underline-offset-2 hover:text-olive-700 dark:text-mustard dark:hover:text-mustard/80"
                                    >
                                        Upgrade to Premium
                                    </Link>{' '}
                                    for up to{' '}
                                    {eatDrinkMenuLimit('premium')} menu pages.
                                </>
                            )}
                        </p>
                    ) : (
                        <button
                            type="button"
                            onClick={() =>
                                addItem('menus', {
                                    title: '',
                                    images: [],
                                })
                            }
                            className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                        >
                            <Plus className="h-4 w-4" />
                            Add menu page
                            {menuLimit != null
                                ? ` (${menus.length}/${menuLimit})`
                                : ''}
                        </button>
                    )}
                </Section>
                ) : null}

                {showDeals ? (
                <Section
                    title="Deals / offers / happy hour"
                    blurb="Highlighted specials shown in a featured block on your listing page."
                >
                    <ul className="space-y-3">
                        {deals.map((item, index) => (
                            <li
                                key={`deal-${index}`}
                                className="space-y-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Offer {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('deals', index)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={label}>Title</label>
                                    <input
                                        className={field}
                                        value={item.title || ''}
                                        onChange={(e) =>
                                            updateItem('deals', index, {
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. Sunset happy hour"
                                    />
                                </div>
                                <div>
                                    <RichTextEditor
                                        id={`deal-details-${index}`}
                                        label="Details"
                                        value={item.description || ''}
                                        onChange={(html) =>
                                            updateItem('deals', index, {
                                                description: html,
                                            })
                                        }
                                        placeholder="2-for-1 cocktails · Weekdays 5–7pm"
                                        allowImages={false}
                                        compact
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() =>
                            addItem('deals', { title: '', description: '' })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                    >
                        <Plus className="h-4 w-4" />
                        Add offer
                    </button>
                </Section>
                ) : null}

                {showLiveMusic ? (
                <Section
                    title="Events & live music"
                    blurb="Upcoming gigs and live music nights shown as a schedule on your page."
                >
                    <ul className="space-y-3">
                        {schedule.map((item, index) => {
                            const scheduleType =
                                item.type === 'recurring' ||
                                (!item.date && item.weekday)
                                    ? 'recurring'
                                    : 'once';

                            return (
                                <li
                                    key={`live-${index}`}
                                    className="space-y-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                            Gig {index + 1}
                                        </span>
                                        <RowActions
                                            onRemove={() =>
                                                removeItem(
                                                    'event_schedule',
                                                    index,
                                                )
                                            }
                                        />
                                    </div>

                                    <div>
                                        <p className={label}>Schedule</p>
                                        <div className="flex flex-wrap gap-2">
                                            {[
                                                {
                                                    key: 'once',
                                                    text: 'One-time date',
                                                },
                                                {
                                                    key: 'recurring',
                                                    text: 'Every week',
                                                },
                                            ].map((opt) => (
                                                <button
                                                    key={opt.key}
                                                    type="button"
                                                    onClick={() =>
                                                        updateGig(index, {
                                                            type: opt.key,
                                                            ...(opt.key ===
                                                            'once'
                                                                ? {
                                                                      weekday:
                                                                          '',
                                                                  }
                                                                : {
                                                                      date: '',
                                                                  }),
                                                        })
                                                    }
                                                    className={`rounded-sm px-3.5 py-2 text-sm font-semibold transition ${
                                                        scheduleType ===
                                                        opt.key
                                                            ? 'bg-olive-900 text-white'
                                                            : 'bg-white text-olive-700 ring-1 ring-olive-200 hover:bg-olive-50'
                                                    }`}
                                                >
                                                    {opt.text}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {scheduleType === 'once' ? (
                                        <div>
                                            <label
                                                className={label}
                                                htmlFor={`gig-date-${index}`}
                                            >
                                                Date
                                            </label>
                                            <input
                                                id={`gig-date-${index}`}
                                                type="date"
                                                className={field}
                                                value={item.date || ''}
                                                onChange={(e) =>
                                                    updateGig(index, {
                                                        type: 'once',
                                                        date: e.target.value,
                                                    })
                                                }
                                            />
                                            {!item.date && item.label ? (
                                                <p className={help}>
                                                    Currently shown as “
                                                    {item.label}”. Pick a date
                                                    to update it.
                                                </p>
                                            ) : null}
                                        </div>
                                    ) : (
                                        <div>
                                            <label
                                                className={label}
                                                htmlFor={`gig-weekday-${index}`}
                                            >
                                                Day of the week
                                            </label>
                                            <select
                                                id={`gig-weekday-${index}`}
                                                className={field}
                                                value={item.weekday || ''}
                                                onChange={(e) =>
                                                    updateGig(index, {
                                                        type: 'recurring',
                                                        weekday: e.target.value,
                                                    })
                                                }
                                            >
                                                <option value="">
                                                    Select day…
                                                </option>
                                                {WEEKDAYS.map((day) => (
                                                    <option
                                                        key={day.key}
                                                        value={day.key}
                                                    >
                                                        Every {day.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <p className={help}>
                                                e.g. Karaoke night every
                                                Wednesday
                                            </p>
                                        </div>
                                    )}

                                    <div>
                                        <label
                                            className={label}
                                            htmlFor={`gig-time-${index}`}
                                        >
                                            Time{' '}
                                            <span className="font-normal text-olive-400">
                                                (optional)
                                            </span>
                                        </label>
                                        <input
                                            id={`gig-time-${index}`}
                                            type="time"
                                            className={field}
                                            value={item.time || ''}
                                            onChange={(e) =>
                                                updateGig(index, {
                                                    time: e.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label
                                            className={label}
                                            htmlFor={`gig-what-${index}`}
                                        >
                                            What’s on
                                        </label>
                                        <input
                                            id={`gig-what-${index}`}
                                            className={field}
                                            value={item.value || ''}
                                            onChange={(e) =>
                                                updateGig(index, {
                                                    value: e.target.value,
                                                })
                                            }
                                            placeholder="Acoustic night with local artists"
                                        />
                                    </div>

                                    {formatGigWhenLabel(item) ? (
                                        <p className="text-xs font-medium text-olive-600">
                                            Shows as:{' '}
                                            <span className="text-olive-900">
                                                {formatGigWhenLabel(item)}
                                            </span>
                                        </p>
                                    ) : null}
                                </li>
                            );
                        })}
                    </ul>
                    <button
                        type="button"
                        onClick={() =>
                            addItem('event_schedule', {
                                type: 'once',
                                date: '',
                                time: '',
                                weekday: '',
                                value: '',
                                label: '',
                            })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                    >
                        <Plus className="h-4 w-4" />
                        Add gig
                    </button>
                </Section>
                ) : null}
                </>
            ) : null}

            {showStayRoomTypes ? (
                <Section
                    title="Room types"
                    blurb={stayRoomTypeHelp(tier)}
                >
                    <ul className="space-y-4">
                        {roomTypes.map((item, index) => (
                            <li
                                key={`room-type-${index}`}
                                className="space-y-3 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Room {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() => removeRoomType(index)}
                                    />
                                </div>
                                <RoomTitleField
                                    id={`room-type-title-${index}`}
                                    value={item.title || ''}
                                    onChange={(title) =>
                                        patchRoomType(index, { title })
                                    }
                                />
                                <div>
                                    <label
                                        className={label}
                                        htmlFor={`room-type-price-${index}`}
                                    >
                                        Price
                                    </label>
                                    <input
                                        id={`room-type-price-${index}`}
                                        className={field}
                                        value={item.price || ''}
                                        onChange={(e) =>
                                            patchRoomType(index, {
                                                price: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. KES 12,000 / night"
                                    />
                                </div>
                                <div>
                                    <RichTextEditor
                                        id={`room-type-description-${index}`}
                                        label="Description"
                                        value={item.description || ''}
                                        onChange={(html) =>
                                            patchRoomType(index, {
                                                description: html,
                                            })
                                        }
                                        placeholder="Beds, view, who it suits…"
                                        help="A short note guests see under this room type."
                                        allowImages={false}
                                        compact
                                    />
                                </div>
                                <AmenitiesPicker
                                    amenities={amenityOptions}
                                    selected={
                                        Array.isArray(item.amenities)
                                            ? item.amenities
                                            : []
                                    }
                                    categoryKey={categoryKey}
                                    storeUrl={amenityStoreUrl}
                                    inputId={`room-type-amenities-${index}`}
                                    labelText="Room amenities"
                                    helpText="Only extras unique to this room type: AC, ensuite, kitchenette, balcony, TV. Shared facilities belong under Property amenities."
                                    onChange={(amenities) =>
                                        patchRoomType(index, { amenities })
                                    }
                                    onCreated={onAmenityCreated}
                                />
                                <div>
                                    <p className={label}>Photos</p>
                                    <MenuImagesEditor
                                        inputId={`room-type-images-${index}`}
                                        images={roomTypeItemImages(item)}
                                        maxImages={imagesPerRoomType}
                                        libraryRoute={libraryRoute}
                                        uploadUrl={uploadUrl}
                                        onChange={(nextImages) =>
                                            patchRoomType(index, {
                                                images: nextImages,
                                                image: '',
                                            })
                                        }
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    {atRoomTypeLimit ? (
                        <p className={help}>
                            You’ve reached the limit of {roomTypeLimit} room
                            types for this plan.
                        </p>
                    ) : (
                        <button
                            type="button"
                            onClick={addRoomType}
                            className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                        >
                            <Plus className="h-4 w-4" />
                            Add room type
                            {roomTypeLimit != null
                                ? ` (${roomTypes.length}/${roomTypeLimit})`
                                : ''}
                        </button>
                    )}
                </Section>
            ) : null}

            {showStayOffers ? (
                <Section
                    title="Seasonal pricing / special offers"
                    blurb="Promote resident rates, holiday weekends, and limited-time discounts."
                >
                    <ul className="space-y-3">
                        {deals.map((item, index) => (
                            <li
                                key={`stay-deal-${index}`}
                                className="space-y-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Offer {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('deals', index)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={label}>Title</label>
                                    <input
                                        className={field}
                                        value={item.title || ''}
                                        onChange={(e) =>
                                            updateItem('deals', index, {
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. Resident midweek rate"
                                    />
                                </div>
                                <div>
                                    <RichTextEditor
                                        id={`stay-deal-details-${index}`}
                                        label="Details"
                                        value={item.description || ''}
                                        onChange={(html) =>
                                            updateItem('deals', index, {
                                                description: html,
                                            })
                                        }
                                        placeholder="Valid dates, discount amount, booking notes…"
                                        allowImages={false}
                                        compact
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() =>
                            addItem('deals', { title: '', description: '' })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                    >
                        <Plus className="h-4 w-4" />
                        Add offer
                    </button>
                </Section>
            ) : null}

            {categoryKey === 'events' ? (
                <>
                    {showEventAgenda ? (
                        <>
                            <Section
                                title="Line-up"
                                blurb="Acts, speakers, or segments in order."
                            >
                                <ul className="space-y-3">
                                    {agenda.map((item, index) => (
                                        <li
                                            key={`agenda-${index}`}
                                            className="grid gap-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3 sm:grid-cols-[minmax(7.5rem,9rem)_minmax(0,1fr)_auto] sm:items-end"
                                        >
                                            <div className="min-w-0">
                                                <label
                                                    className={label}
                                                    htmlFor={`agenda_time_${index}`}
                                                >
                                                    Time
                                                </label>
                                                <input
                                                    id={`agenda_time_${index}`}
                                                    type="time"
                                                    className={field}
                                                    value={toTimeInputValue(
                                                        item.time,
                                                    )}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            'agenda',
                                                            index,
                                                            {
                                                                time: e.target
                                                                    .value,
                                                            },
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div>
                                                <label className={label}>
                                                    Title
                                                </label>
                                                <input
                                                    className={field}
                                                    value={item.title || ''}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            'agenda',
                                                            index,
                                                            {
                                                                title: e.target
                                                                    .value,
                                                            },
                                                        )
                                                    }
                                                    placeholder="Opening set"
                                                />
                                            </div>
                                            <RowActions
                                                onRemove={() =>
                                                    removeItem('agenda', index)
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                                <button
                                    type="button"
                                    onClick={() =>
                                        addItem('agenda', {
                                            time: '',
                                            title: '',
                                        })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add line-up item
                                </button>
                            </Section>

                            <Section
                                title="Day plan"
                                blurb="Short labels visitors scan (Show starts, Last entry). Not the full programme. Doors open belongs under Date & time above."
                            >
                                <ul className="space-y-3">
                                    {schedule.map((item, index) => (
                                        <li
                                            key={`sched-${index}`}
                                            className="grid gap-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(7.5rem,9rem)_auto] sm:items-end"
                                        >
                                            <div className="min-w-0">
                                                <label
                                                    className={label}
                                                    htmlFor={`day_plan_label_${index}`}
                                                >
                                                    Label
                                                </label>
                                                <input
                                                    id={`day_plan_label_${index}`}
                                                    className={field}
                                                    value={item.label || ''}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            'event_schedule',
                                                            index,
                                                            {
                                                                label: e.target
                                                                    .value,
                                                            },
                                                        )
                                                    }
                                                    placeholder="Last entry"
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <label
                                                    className={label}
                                                    htmlFor={`day_plan_time_${index}`}
                                                >
                                                    Time
                                                </label>
                                                <input
                                                    id={`day_plan_time_${index}`}
                                                    type="time"
                                                    className={field}
                                                    value={toTimeInputValue(
                                                        item.value,
                                                    )}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            'event_schedule',
                                                            index,
                                                            {
                                                                value: e.target
                                                                    .value,
                                                            },
                                                        )
                                                    }
                                                />
                                            </div>
                                            <RowActions
                                                onRemove={() =>
                                                    removeItem(
                                                        'event_schedule',
                                                        index,
                                                    )
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                                <button
                                    type="button"
                                    onClick={() =>
                                        addItem('event_schedule', {
                                            label: '',
                                            value: '',
                                        })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add day plan row
                                </button>
                            </Section>
                        </>
                    ) : (
                        <EventsTierUpsell tier={tier} isAdmin={isAdmin} />
                    )}

                    <Section
                        title="Who is behind it"
                        blurb="Organiser and optional sponsors shown on the event page."
                    >
                        <div
                            className="min-w-0"
                            data-error-field="organiser"
                        >
                            <FieldLabel htmlFor="detail_organiser" required>
                                Organiser
                            </FieldLabel>
                            <input
                                id="detail_organiser"
                                className={field}
                                value={details.organiser || ''}
                                onChange={(e) =>
                                    setDetail('organiser', e.target.value)
                                }
                                placeholder="Who is hosting?"
                                required
                                aria-invalid={
                                    errors.organiser ? true : undefined
                                }
                                aria-describedby={
                                    errors.organiser
                                        ? 'organiser-error'
                                        : undefined
                                }
                            />
                            <FieldError
                                id="organiser-error"
                                message={errors.organiser}
                            />
                        </div>

                        {showEventSponsors ? (
                            <div className="mt-5 space-y-3">
                                <p className="text-sm font-semibold text-olive-800 dark:text-olive-200">
                                    Sponsors
                                </p>
                                <ul className="space-y-3">
                                    {sponsors.map((item, index) => (
                                        <li
                                            key={`sponsor-${index}`}
                                            className="min-w-0 rounded-xl border border-olive-100 bg-olive-50/40 p-3 sm:p-4 dark:border-olive-800 dark:bg-olive-950/40"
                                        >
                                            <div className="mb-3 flex items-center justify-between gap-2">
                                                <span className="text-xs font-semibold text-olive-500 dark:text-olive-400">
                                                    Sponsor {index + 1}
                                                </span>
                                                <RowActions
                                                    onRemove={() =>
                                                        removeItem(
                                                            'sponsors',
                                                            index,
                                                        )
                                                    }
                                                />
                                            </div>
                                            <SponsorRowFields
                                                id={`sponsor_${index}`}
                                                image={item.logo}
                                                name={item.name || ''}
                                                libraryRoute={libraryRoute}
                                                uploadUrl={uploadUrl}
                                                onChangeLogo={(logo) =>
                                                    updateItem(
                                                        'sponsors',
                                                        index,
                                                        { logo },
                                                    )
                                                }
                                                onChangeName={(nextName) =>
                                                    updateItem(
                                                        'sponsors',
                                                        index,
                                                        { name: nextName },
                                                    )
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                                <button
                                    type="button"
                                    onClick={() =>
                                        addItem('sponsors', {
                                            name: '',
                                            logo: '',
                                        })
                                    }
                                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-olive-800 dark:bg-mustard dark:text-olive-950 dark:hover:bg-mustard/90"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add sponsor
                                </button>
                            </div>
                        ) : showEventAgenda ? (
                            <div className="mt-5">
                                <EventsTierUpsell
                                    tier={tier}
                                    isAdmin={isAdmin}
                                />
                            </div>
                        ) : null}
                    </Section>

                    {showEventPayments ? (
                        <Section
                            title="Ways to pay"
                            blurb="Payment methods accepted at the gate or on site."
                        >
                            <SuggestTagsPicker
                                id="event_payments"
                                value={
                                    Array.isArray(details.payments)
                                        ? details.payments
                                        : []
                                }
                                onChange={(next) =>
                                    setDetail('payments', next)
                                }
                                options={PAYMENT_OPTIONS}
                                labelText="Payment methods"
                                placeholder="Search or add a payment method…"
                                suggestionsLabel="Common options"
                            />
                        </Section>
                    ) : null}
                </>
            ) : null}

            {categoryKey === 'shopping' && !showShoppingProducts ? (
                <ShoppingTierUpsell tier={tier} isAdmin={isAdmin} />
            ) : null}

            {showShoppingOffers ? (
                <Section
                    title="Current offers / sales banner"
                    blurb="Highlight promotions shown prominently on your shop page."
                >
                    <ul className="space-y-3">
                        {deals.map((item, index) => (
                            <li
                                key={`shop-deal-${index}`}
                                className="space-y-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Offer {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('deals', index)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={label}>Title</label>
                                    <input
                                        className={field}
                                        value={item.title || ''}
                                        onChange={(e) =>
                                            updateItem('deals', index, {
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. 20% off sneakers this week"
                                    />
                                </div>
                                <div>
                                    <RichTextEditor
                                        id={`shop-deal-details-${index}`}
                                        label="Details"
                                        value={item.description || ''}
                                        onChange={(html) =>
                                            updateItem('deals', index, {
                                                description: html,
                                            })
                                        }
                                        placeholder="Valid dates, discount terms, promo codes…"
                                        allowImages={false}
                                        compact
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() =>
                            addItem('deals', { title: '', description: '' })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                    >
                        <Plus className="h-4 w-4" />
                        Add offer
                    </button>
                </Section>
            ) : null}

            {showShoppingProducts ? (
                <Section
                    title="Product showcase"
                    blurb={shoppingProductHelp(tier)}
                >
                    <ul className="space-y-4">
                        {products.map((item, index) => (
                            <li
                                key={`product-${index}`}
                                className="space-y-4 rounded-xl border border-olive-100 bg-olive-50/40 p-3 sm:p-4 dark:border-olive-800 dark:bg-olive-950/40"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500 dark:text-olive-400">
                                        Product {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('products', index)
                                        }
                                    />
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="min-w-0">
                                        <label className={label}>Name</label>
                                        <input
                                            className={field}
                                            value={item.name || ''}
                                            onChange={(e) =>
                                                updateItem('products', index, {
                                                    name: e.target.value,
                                                })
                                            }
                                            placeholder="Product name"
                                        />
                                    </div>
                                    <ProductCategoryField
                                        id={`product-category-${index}`}
                                        value={item.category || ''}
                                        options={productCategories}
                                        storeUrl={productCategoryStoreUrl}
                                        onChange={(category) =>
                                            updateItem('products', index, {
                                                category,
                                            })
                                        }
                                        onCreated={onProductCategoryCreated}
                                    />
                                    <div className="min-w-0 sm:col-span-2 sm:max-w-md">
                                        <label
                                            className={label}
                                            htmlFor={`product-price-${index}`}
                                        >
                                            Price
                                        </label>
                                        <div className="flex min-w-0 overflow-hidden border border-olive-900/20 bg-white focus-within:border-olive-900 dark:border-olive-700 dark:bg-olive-950 dark:focus-within:border-mustard">
                                            <select
                                                id={`product-currency-${index}`}
                                                className="w-[5.75rem] shrink-0 border-0 border-r border-olive-900/20 bg-olive-50/80 px-3 py-3 text-sm font-semibold text-olive-800 outline-none dark:border-olive-700 dark:bg-olive-900 dark:text-olive-100"
                                                value={normalizeProductCurrency(
                                                    item.currency,
                                                )}
                                                onChange={(e) =>
                                                    updateItem(
                                                        'products',
                                                        index,
                                                        {
                                                            currency:
                                                                normalizeProductCurrency(
                                                                    e.target
                                                                        .value,
                                                                ),
                                                        },
                                                    )
                                                }
                                                aria-label="Currency"
                                            >
                                                {PRODUCT_CURRENCIES.map(
                                                    (option) => (
                                                        <option
                                                            key={option.code}
                                                            value={option.code}
                                                        >
                                                            {option.label}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                            <input
                                                id={`product-price-${index}`}
                                                type="number"
                                                inputMode="numeric"
                                                min={0}
                                                step={1}
                                                className="min-w-0 flex-1 border-0 bg-transparent px-3.5 py-3 text-base text-olive-900 outline-none placeholder:text-olive-400 dark:text-olive-50 dark:placeholder:text-olive-500"
                                                value={String(
                                                    item.price ?? '',
                                                ).replace(/\D+/g, '')}
                                                onChange={(e) => {
                                                    const digits = String(
                                                        e.target.value,
                                                    ).replace(/\D+/g, '');
                                                    updateItem(
                                                        'products',
                                                        index,
                                                        {
                                                            price:
                                                                digits === ''
                                                                    ? ''
                                                                    : Number(
                                                                          digits,
                                                                      ),
                                                        },
                                                    );
                                                }}
                                                onKeyDown={(e) => {
                                                    if (
                                                        [
                                                            'e',
                                                            'E',
                                                            '+',
                                                            '-',
                                                            '.',
                                                            ',',
                                                        ].includes(e.key)
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                placeholder="0"
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <RichTextEditor
                                    id={`product-description-${index}`}
                                    label="Description"
                                    value={item.description || ''}
                                    onChange={(html) =>
                                        updateItem('products', index, {
                                            description: html,
                                        })
                                    }
                                    placeholder="Short description, highlights, sizes…"
                                    allowImages={false}
                                    compact
                                />
                                <div className="min-w-0">
                                    <p className={label}>Product images</p>
                                    <MenuImagesEditor
                                        inputId={`product-image-${index}`}
                                        images={productItemImages(item)}
                                        maxImages={imagesPerProduct}
                                        libraryRoute={libraryRoute}
                                        uploadUrl={uploadUrl}
                                        onChange={(urls) =>
                                            updateItem('products', index, {
                                                images: urls,
                                                image: urls[0] || '',
                                            })
                                        }
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        disabled={atShoppingProductLimit}
                        onClick={() =>
                            addItem('products', {
                                name: '',
                                category: '',
                                price: '',
                                currency: 'KES',
                                description: '',
                                image: '',
                                images: [],
                            })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus className="h-4 w-4" />
                        Add product
                    </button>
                </Section>
            ) : null}

            {categoryKey === 'services' &&
            !showServicesList &&
            !showServicesPortfolio ? (
                <ServicesTierUpsell tier={tier} isAdmin={isAdmin} />
            ) : null}

            {showServicesList ? (
                <Section
                    title="Service menu"
                    blurb={servicesServiceHelp(tier)}
                >
                    <ul className="space-y-4">
                        {pricedServices.map((item, index) => (
                            <li
                                key={`service-${index}`}
                                className="space-y-4 rounded-xl border border-olive-100 bg-olive-50/40 p-3 sm:p-4 dark:border-olive-800 dark:bg-olive-950/40"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500 dark:text-olive-400">
                                        Service {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('services', index)
                                        }
                                    />
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="min-w-0">
                                        <label className={label}>Name</label>
                                        <input
                                            className={field}
                                            value={item.name || ''}
                                            onChange={(e) =>
                                                updateItem('services', index, {
                                                    name: e.target.value,
                                                })
                                            }
                                            placeholder="Service name"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <label className={label}>
                                            Category
                                        </label>
                                        <input
                                            className={field}
                                            value={item.category || ''}
                                            onChange={(e) =>
                                                updateItem('services', index, {
                                                    category: e.target.value,
                                                })
                                            }
                                            placeholder="e.g. Repairs, Design"
                                        />
                                    </div>
                                    <div className="min-w-0 sm:col-span-2 sm:max-w-md">
                                        <label
                                            className={label}
                                            htmlFor={`service-price-${index}`}
                                        >
                                            Price
                                        </label>
                                        <div className="flex min-w-0 overflow-hidden border border-olive-900/20 bg-white focus-within:border-olive-900 dark:border-olive-700 dark:bg-olive-950 dark:focus-within:border-mustard">
                                            <select
                                                id={`service-currency-${index}`}
                                                className="w-[5.75rem] shrink-0 border-0 border-r border-olive-900/20 bg-olive-50/80 px-3 py-3 text-sm font-semibold text-olive-800 outline-none dark:border-olive-700 dark:bg-olive-900 dark:text-olive-100"
                                                value={normalizeProductCurrency(
                                                    item.currency,
                                                )}
                                                onChange={(e) =>
                                                    updateItem(
                                                        'services',
                                                        index,
                                                        {
                                                            currency:
                                                                normalizeProductCurrency(
                                                                    e.target
                                                                        .value,
                                                                ),
                                                        },
                                                    )
                                                }
                                                aria-label="Currency"
                                            >
                                                {PRODUCT_CURRENCIES.map(
                                                    (option) => (
                                                        <option
                                                            key={option.code}
                                                            value={option.code}
                                                        >
                                                            {option.label}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                            <input
                                                id={`service-price-${index}`}
                                                type="number"
                                                inputMode="numeric"
                                                min={0}
                                                step={1}
                                                className="min-w-0 flex-1 border-0 bg-transparent px-3.5 py-3 text-base text-olive-900 outline-none placeholder:text-olive-400 dark:text-olive-50 dark:placeholder:text-olive-500"
                                                value={String(
                                                    item.price ?? '',
                                                ).replace(/\D+/g, '')}
                                                onChange={(e) => {
                                                    const digits = String(
                                                        e.target.value,
                                                    ).replace(/\D+/g, '');
                                                    updateItem(
                                                        'services',
                                                        index,
                                                        {
                                                            price:
                                                                digits === ''
                                                                    ? ''
                                                                    : Number(
                                                                          digits,
                                                                      ),
                                                        },
                                                    );
                                                }}
                                                onKeyDown={(e) => {
                                                    if (
                                                        [
                                                            'e',
                                                            'E',
                                                            '+',
                                                            '-',
                                                            '.',
                                                            ',',
                                                        ].includes(e.key)
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                placeholder="0"
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <RichTextEditor
                                    id={`service-description-${index}`}
                                    label="Description"
                                    value={item.description || ''}
                                    onChange={(html) =>
                                        updateItem('services', index, {
                                            description: html,
                                        })
                                    }
                                    placeholder="What’s included, turnaround, notes…"
                                    allowImages={false}
                                    compact
                                />
                                <div className="min-w-0">
                                    <p className={label}>Service images</p>
                                    <MenuImagesEditor
                                        inputId={`service-image-${index}`}
                                        images={serviceItemImages(item)}
                                        maxImages={imagesPerService}
                                        libraryRoute={libraryRoute}
                                        uploadUrl={uploadUrl}
                                        onChange={(urls) =>
                                            updateItem('services', index, {
                                                images: urls,
                                                image: urls[0] || '',
                                            })
                                        }
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        disabled={atServicesLimit}
                        onClick={() =>
                            addItem('services', {
                                name: '',
                                category: '',
                                price: '',
                                currency: 'KES',
                                description: '',
                                image: '',
                                images: [],
                            })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus className="h-4 w-4" />
                        Add service
                    </button>
                </Section>
            ) : null}

            {showServicesPortfolio ? (
                <Section
                    title="Portfolio / past work"
                    blurb={`${servicesPortfolioHelp(tier)} Add a category to group similar work on your public portfolio.`}
                >
                    <ul className="space-y-4">
                        {portfolio.map((item, index) => (
                            <li
                                key={`portfolio-${index}`}
                                className="space-y-3 rounded-xl border border-olive-100 bg-olive-50/40 p-3 sm:p-4 dark:border-olive-800 dark:bg-olive-950/40"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Work {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('portfolio', index)
                                        }
                                    />
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className={label}>Title</label>
                                        <input
                                            className={field}
                                            value={item.title || ''}
                                            onChange={(e) =>
                                                updateItem('portfolio', index, {
                                                    title: e.target.value,
                                                })
                                            }
                                            placeholder="Project or client name"
                                        />
                                    </div>
                                    <ProductCategoryField
                                        id={`portfolio-category-${index}`}
                                        value={item.category || ''}
                                        options={portfolioCategories}
                                        storeUrl={productCategoryStoreUrl}
                                        maxLength={80}
                                        categoryType="services_portfolio"
                                        onChange={(category) =>
                                            updateItem('portfolio', index, {
                                                category,
                                            })
                                        }
                                        onCreated={onPortfolioCategoryCreated}
                                    />
                                    <div>
                                        <label className={label}>
                                            Link to work
                                        </label>
                                        <input
                                            className={field}
                                            value={item.url || ''}
                                            onChange={(e) =>
                                                updateItem('portfolio', index, {
                                                    url: e.target.value,
                                                })
                                            }
                                            placeholder="https://… (Behance, Drive, site…)"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className={label}>
                                            Short description
                                        </label>
                                        <input
                                            className={field}
                                            value={item.description || ''}
                                            onChange={(e) =>
                                                updateItem('portfolio', index, {
                                                    description: e.target.value,
                                                })
                                            }
                                            placeholder="What you delivered"
                                        />
                                    </div>
                                </div>
                                <div className="min-w-0">
                                    <p className={label}>Work images</p>
                                    <MenuImagesEditor
                                        inputId={`portfolio-image-${index}`}
                                        images={portfolioItemImages(item)}
                                        maxImages={imagesPerPortfolio}
                                        libraryRoute={libraryRoute}
                                        uploadUrl={uploadUrl}
                                        onChange={(urls) =>
                                            updateItem('portfolio', index, {
                                                images: urls,
                                                image: urls[0] || '',
                                            })
                                        }
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        disabled={atPortfolioLimit}
                        onClick={() =>
                            addItem('portfolio', {
                                title: '',
                                category: '',
                                url: '',
                                description: '',
                                image: '',
                                images: [],
                            })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus className="h-4 w-4" />
                        Add work
                    </button>
                </Section>
            ) : null}

            {showServicesOffers || showThingsToDoOffers ? (
                <Section
                    title={
                        showThingsToDoOffers
                            ? 'Special offers'
                            : 'Current offers'
                    }
                    blurb="Promote packages, seasonal rates, or limited-time discounts."
                >
                    <ul className="space-y-3">
                        {deals.map((item, index) => (
                            <li
                                key={`svc-deal-${index}`}
                                className="space-y-2 rounded-xl border border-olive-100 bg-olive-50/40 p-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-olive-500">
                                        Offer {index + 1}
                                    </span>
                                    <RowActions
                                        onRemove={() =>
                                            removeItem('deals', index)
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={label}>Title</label>
                                    <input
                                        className={field}
                                        value={item.title || ''}
                                        onChange={(e) =>
                                            updateItem('deals', index, {
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. 10% off weekday bookings"
                                    />
                                </div>
                                <div>
                                    <RichTextEditor
                                        id={`svc-deal-details-${index}`}
                                        label="Details"
                                        value={item.description || ''}
                                        onChange={(html) =>
                                            updateItem('deals', index, {
                                                description: html,
                                            })
                                        }
                                        placeholder="Valid dates, terms…"
                                        allowImages={false}
                                        compact
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() =>
                            addItem('deals', { title: '', description: '' })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3.5 py-2 text-sm font-semibold text-white"
                    >
                        <Plus className="h-4 w-4" />
                        Add offer
                    </button>
                </Section>
            ) : null}

        </div>
        </SectionErrorBoundary>
    );
}

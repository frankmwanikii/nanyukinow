import { PinMark } from '@/Components/site/Mark';
import { Loader2, Search, X } from '@/Components/site/LucideCompat';
import { mapPinDataUrl } from '@/utils/mapPin';
import { useMapProvider } from '@/utils/mapProvider';
import { useEffect, useRef, useState } from 'react';
import { field, help, label } from './fieldStyles';

export const MAX_BRANCHES = 10;

const EMPTY_BRANCH = { label: '', address: '', latitude: null, longitude: null };
const SUGGESTION_PIN_SRC = mapPinDataUrl({ fill: '#f2b82e' });

function parseCoord(value) {
    const n = typeof value === 'number' ? value : Number.parseFloat(value);
    return Number.isFinite(n) ? n : null;
}

/** Reads "-0.01, 37.07" or a Google Maps link containing "@lat,lng". */
export function coordsFromText(text) {
    const value = String(text || '').trim();
    const match =
        value.match(/@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) ||
        value.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
    if (!match) return null;

    const latitude = Number(match[1]);
    const longitude = Number(match[2]);
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;

    return {
        latitude: Number(latitude.toFixed(7)),
        longitude: Number(longitude.toFixed(7)),
    };
}

async function searchPlaces(q) {
    try {
        const res = await fetch(
            `/account/places/search?q=${encodeURIComponent(q)}`,
            {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                credentials: 'same-origin',
            },
        );
        if (!res.ok) return [];
        const data = await res.json();
        return (data.results || []).filter(
            (r) =>
                Number.isFinite(Number(r.latitude)) &&
                Number.isFinite(Number(r.longitude)),
        );
    } catch {
        return [];
    }
}

function BranchRow({ index, branch, providerLabel, onChange, onRemove }) {
    const [query, setQuery] = useState('');
    const [predictions, setPredictions] = useState([]);
    const [open, setOpen] = useState(false);
    const [searching, setSearching] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const debounceRef = useRef(null);
    const lat = parseCoord(branch.latitude);
    const lng = parseCoord(branch.longitude);
    const hasPin = lat !== null && lng !== null;
    const idBase = `branch_${index}`;

    useEffect(() => () => window.clearTimeout(debounceRef.current), []);

    const onQueryChange = (value) => {
        setQuery(value);
        window.clearTimeout(debounceRef.current);

        const coords = coordsFromText(value);
        if (coords) {
            onChange(coords);
            setQuery('');
            setPredictions([]);
            setOpen(false);
            return;
        }

        const q = value.trim();
        if (q.length < 2) {
            setPredictions([]);
            setOpen(false);
            return;
        }
        debounceRef.current = window.setTimeout(async () => {
            setSearching(true);
            const list = (await searchPlaces(q)).slice(0, 10);
            setSearching(false);
            setPredictions(list);
            setActiveIndex(list.length ? 0 : -1);
            setOpen(true);
        }, 300);
    };

    const selectPrediction = (place) => {
        const partial = {
            latitude: Number(Number(place.latitude).toFixed(7)),
            longitude: Number(Number(place.longitude).toFixed(7)),
        };
        if (!String(branch.address || '').trim()) {
            partial.address = String(
                place.address || place.description || '',
            ).slice(0, 255);
        }
        onChange(partial);
        setQuery('');
        setPredictions([]);
        setOpen(false);
    };

    const onKeyDown = (event) => {
        if (!open || !predictions.length) return;
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((i) => (i + 1) % predictions.length);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex(
                (i) => (i - 1 + predictions.length) % predictions.length,
            );
        } else if (event.key === 'Enter' && activeIndex >= 0) {
            event.preventDefault();
            selectPrediction(predictions[activeIndex]);
        } else if (event.key === 'Escape') {
            setOpen(false);
        }
    };

    return (
        <li className="space-y-4 border border-olive-900/15 p-4 sm:p-5 dark:border-olive-800">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-olive-900 dark:text-olive-100">
                    Location {index + 2}
                </p>
                <button
                    type="button"
                    onClick={onRemove}
                    className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-olive-600 hover:text-rose-700 dark:text-olive-400"
                >
                    <X className="h-4 w-4" />
                    Remove
                </button>
            </div>

            <div>
                <label className={label} htmlFor={`${idBase}_label`}>
                    Branch name
                </label>
                <input
                    id={`${idBase}_label`}
                    className={field}
                    value={branch.label || ''}
                    maxLength={80}
                    placeholder="e.g. Timau branch"
                    onChange={(e) => onChange({ label: e.target.value })}
                    autoComplete="off"
                />
            </div>

            <div>
                <label className={label} htmlFor={`${idBase}_address`}>
                    Physical address / building name
                </label>
                <input
                    id={`${idBase}_address`}
                    className={field}
                    value={branch.address || ''}
                    maxLength={255}
                    placeholder="e.g. Cedars Mall, Kenyatta Highway"
                    onChange={(e) => onChange({ address: e.target.value })}
                    autoComplete="off"
                />
            </div>

            <div>
                <label className={label} htmlFor={`${idBase}_search`}>
                    Map location ({providerLabel})
                </label>
                <div className="relative z-20">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-olive-500" />
                    <input
                        id={`${idBase}_search`}
                        className={`${field} pl-10 pr-10`}
                        placeholder="Start typing a place, street, or landmark…"
                        value={query}
                        onChange={(e) => onQueryChange(e.target.value)}
                        onKeyDown={onKeyDown}
                        onFocus={() => {
                            if (predictions.length) setOpen(true);
                        }}
                        onBlur={() => window.setTimeout(() => setOpen(false), 180)}
                        autoComplete="off"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={`${idBase}_suggestions`}
                        aria-autocomplete="list"
                    />
                    {searching ? (
                        <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-olive-400" />
                    ) : query ? (
                        <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-olive-400 hover:text-olive-700"
                            aria-label="Clear search"
                            onClick={() => {
                                setQuery('');
                                setPredictions([]);
                                setOpen(false);
                            }}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    ) : null}

                    {open ? (
                        <ul
                            id={`${idBase}_suggestions`}
                            role="listbox"
                            className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-auto border border-olive-900/20 bg-white py-1.5 dark:border-olive-700 dark:bg-olive-900"
                        >
                            {predictions.length ? (
                                predictions.map((place, i) => (
                                    <li
                                        key={place.place_id}
                                        role="option"
                                        aria-selected={i === activeIndex}
                                    >
                                        <button
                                            type="button"
                                            className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition ${
                                                i === activeIndex
                                                    ? 'bg-mustard/25 dark:bg-mustard/15'
                                                    : 'hover:bg-olive-50 dark:hover:bg-olive-800'
                                            }`}
                                            onMouseDown={(e) => e.preventDefault()}
                                            onMouseEnter={() => setActiveIndex(i)}
                                            onClick={() => selectPrediction(place)}
                                        >
                                            <img
                                                src={SUGGESTION_PIN_SRC}
                                                alt=""
                                                width={20}
                                                height={24}
                                                className="mt-0.5 h-5 w-4 shrink-0 object-contain"
                                                aria-hidden
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-semibold text-olive-950 dark:text-olive-50">
                                                    {place.structured_formatting?.main_text ||
                                                        place.description}
                                                </span>
                                                {place.structured_formatting?.secondary_text ? (
                                                    <span className="mt-0.5 block truncate text-xs text-olive-500 dark:text-olive-400">
                                                        {place.structured_formatting.secondary_text}
                                                    </span>
                                                ) : null}
                                            </span>
                                        </button>
                                    </li>
                                ))
                            ) : (
                                <li className="px-3.5 py-3 text-sm text-olive-500 dark:text-olive-400">
                                    No places found. Try another search or
                                    paste coordinates.
                                </li>
                            )}
                        </ul>
                    ) : null}
                </div>
                <p className={help}>
                    {hasPin ? (
                        <>
                            Pin set at{' '}
                            <span className="font-semibold tabular-nums text-olive-800 dark:text-olive-200">
                                {lat.toFixed(5)}, {lng.toFixed(5)}
                            </span>
                            .{' '}
                            <button
                                type="button"
                                className="font-semibold underline underline-offset-2 hover:text-rose-700"
                                onClick={() =>
                                    onChange({ latitude: null, longitude: null })
                                }
                            >
                                Clear pin
                            </button>
                        </>
                    ) : (
                        'Pick a suggestion to set the pin, or paste coordinates or a map link.'
                    )}
                </p>
            </div>
        </li>
    );
}

/**
 * Extra branches or outlets, each with its own pin on the public map.
 */
export default function BranchLocationsInput({ value, onChange, error = null }) {
    const branches = Array.isArray(value) ? value : [];
    const providerLabel =
        useMapProvider() === 'leaflet' ? 'OpenStreetMap' : 'Google Maps';

    const update = (index, partial) => {
        onChange(
            branches.map((branch, i) =>
                i === index ? { ...branch, ...partial } : branch,
            ),
        );
    };

    const remove = (index) => {
        onChange(branches.filter((_, i) => i !== index));
    };

    const add = () => {
        if (branches.length >= MAX_BRANCHES) return;
        onChange([...branches, { ...EMPTY_BRANCH }]);
    };

    return (
        <div className="space-y-3">
            {branches.length ? (
                <ul className="space-y-3">
                    {branches.map((branch, index) => (
                        <BranchRow
                            key={index}
                            index={index}
                            branch={branch}
                            providerLabel={providerLabel}
                            onChange={(partial) => update(index, partial)}
                            onRemove={() => remove(index)}
                        />
                    ))}
                </ul>
            ) : null}

            {branches.length < MAX_BRANCHES ? (
                <div>
                    <button
                        type="button"
                        onClick={add}
                        className="inline-flex min-h-11 items-center gap-2 border border-olive-900/20 px-4 py-2.5 text-sm font-semibold text-olive-900 transition hover:border-olive-900 hover:bg-mustard/20 dark:border-olive-700 dark:text-olive-100"
                    >
                        <PinMark className="h-4 w-4 text-mustard" />
                        Add another location
                    </button>
                    {!branches.length ? (
                        <p className={help}>
                            More than one branch? Each location gets its own
                            pin on your listing map.
                        </p>
                    ) : null}
                </div>
            ) : null}

            {error ? (
                <p className="text-sm text-rose-600" role="alert">
                    {error}
                </p>
            ) : null}
        </div>
    );
}

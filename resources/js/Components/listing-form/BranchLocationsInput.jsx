import { PinMark } from '@/Components/site/Mark';
import { Loader2, X } from '@/Components/site/LucideCompat';
import { useEffect, useRef, useState } from 'react';
import { field, help, label } from './fieldStyles';

export const MAX_BRANCHES = 10;

const EMPTY_BRANCH = { label: '', address: '', latitude: null, longitude: null };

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

function BranchRow({ index, branch, onChange, onRemove }) {
    const [predictions, setPredictions] = useState([]);
    const [open, setOpen] = useState(false);
    const [searching, setSearching] = useState(false);
    const debounceRef = useRef(null);
    const lat = parseCoord(branch.latitude);
    const lng = parseCoord(branch.longitude);
    const hasPin = lat !== null && lng !== null;
    const idBase = `branch_${index}`;

    useEffect(() => () => window.clearTimeout(debounceRef.current), []);

    const onAddressChange = (value) => {
        const coords = coordsFromText(value);
        if (coords) {
            onChange({ ...coords });
            setOpen(false);
            return;
        }

        onChange({ address: value });
        window.clearTimeout(debounceRef.current);
        const q = value.trim();
        if (q.length < 3) {
            setPredictions([]);
            setOpen(false);
            return;
        }
        debounceRef.current = window.setTimeout(async () => {
            setSearching(true);
            const list = (await searchPlaces(q)).slice(0, 6);
            setSearching(false);
            setPredictions(list);
            setOpen(true);
        }, 350);
    };

    const pick = (place) => {
        onChange({
            address: String(place.address || place.description || '').slice(
                0,
                255,
            ),
            latitude: Number(Number(place.latitude).toFixed(7)),
            longitude: Number(Number(place.longitude).toFixed(7)),
        });
        setPredictions([]);
        setOpen(false);
    };

    return (
        <li className="space-y-3 border border-olive-900/15 p-4 dark:border-olive-800">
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
                    Name
                </label>
                <input
                    id={`${idBase}_label`}
                    className={field}
                    value={branch.label || ''}
                    maxLength={80}
                    placeholder="e.g. Town branch"
                    onChange={(e) => onChange({ label: e.target.value })}
                    autoComplete="off"
                />
            </div>

            <div className="relative">
                <label className={label} htmlFor={`${idBase}_address`}>
                    Address
                </label>
                <div className="relative">
                    <input
                        id={`${idBase}_address`}
                        className={`${field} pr-10`}
                        value={branch.address || ''}
                        maxLength={255}
                        placeholder="Search a place or paste a map link"
                        onChange={(e) => onAddressChange(e.target.value)}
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
                    ) : null}
                </div>
                {open ? (
                    <ul
                        id={`${idBase}_suggestions`}
                        role="listbox"
                        className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-auto border border-olive-900/20 bg-white py-1.5 dark:border-olive-700 dark:bg-olive-900"
                    >
                        {predictions.length ? (
                            predictions.map((place) => (
                                <li key={place.place_id} role="option" aria-selected={false}>
                                    <button
                                        type="button"
                                        className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition hover:bg-olive-50 dark:hover:bg-olive-800"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => pick(place)}
                                    >
                                        <PinMark className="mt-0.5 h-4 w-4 shrink-0 text-mustard" />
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
                                No places with a map pin found. Paste a map
                                link or coordinates instead.
                            </li>
                        )}
                    </ul>
                ) : null}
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
                        'Pick a suggestion to drop a pin, or paste coordinates like -0.0123, 37.0734.'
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
            <div>
                <p className={label}>Other locations</p>
                <p className={help}>
                    Have more than one branch? Add each one and it gets its own
                    pin on your listing map.
                </p>
            </div>

            {branches.length ? (
                <ul className="space-y-3">
                    {branches.map((branch, index) => (
                        <BranchRow
                            key={index}
                            index={index}
                            branch={branch}
                            onChange={(partial) => update(index, partial)}
                            onRemove={() => remove(index)}
                        />
                    ))}
                </ul>
            ) : null}

            {branches.length < MAX_BRANCHES ? (
                <button
                    type="button"
                    onClick={add}
                    className="inline-flex min-h-11 items-center gap-2 border border-olive-900/20 px-4 py-2.5 text-sm font-semibold text-olive-900 transition hover:border-olive-900 hover:bg-mustard/20 dark:border-olive-700 dark:text-olive-100"
                >
                    <PinMark className="h-4 w-4 text-mustard" />
                    Add another location
                </button>
            ) : null}

            {error ? (
                <p className="text-sm text-rose-600" role="alert">
                    {error}
                </p>
            ) : null}
        </div>
    );
}

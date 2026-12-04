import { POPULAR_CUISINES } from './categoryFieldConfig';
import SuggestTagsPicker from './SuggestTagsPicker';
import { useMemo } from 'react';

/** Merge popular defaults with DB-discovered tags; popular order wins, case-insensitive. */
export function mergeCuisineOptions(popular = [], discovered = []) {
    const seen = new Set();
    const merged = [];

    for (const name of [...popular, ...discovered]) {
        if (typeof name !== 'string') continue;
        const trimmed = name.trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(trimmed);
    }

    return merged;
}

/** Cuisine multi-select backed by popular suggestions + DB tags + custom. */
export default function CuisinePicker({
    cuisineSuggestions = [],
    ...props
}) {
    const options = useMemo(
        () => mergeCuisineOptions(POPULAR_CUISINES, cuisineSuggestions),
        [cuisineSuggestions],
    );

    return (
        <SuggestTagsPicker
            {...props}
            options={options}
            labelText="Cuisine / specialty"
            placeholder="Search popular cuisines or type your own…"
            suggestionsLabel="Popular cuisines"
            fieldHelp={
                props.fieldHelp ||
                'Start typing to filter popular cuisines, or add your own.'
            }
        />
    );
}

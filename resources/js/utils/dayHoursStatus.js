/** @returns {'open' | 'closed' | 'unset'} */
export function dayHoursStatus(row) {
    if (!row) {
        return 'unset';
    }
    if (
        row.closed === true ||
        String(row.open || '').toLowerCase() === 'closed'
    ) {
        return 'closed';
    }
    if (row.closed === false) {
        return 'open';
    }
    // Legacy rows often omit `closed` but still have times.
    if (row.open || row.close) {
        return 'open';
    }
    return 'unset';
}

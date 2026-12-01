/**
 * Parse a listing hours time string (24h "HH:MM" or 12h "h:mm am/pm").
 * @returns {{ hour: number, minute: number } | null}
 */
export function parseHourMinute(value) {
    if (value == null) return null;
    const raw = String(value).trim();
    if (!raw || raw.toLowerCase() === 'closed') return null;

    const match12 = raw.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
    if (match12) {
        let hour = Number(match12[1]);
        const minute = Number(match12[2]);
        const period = match12[3].toLowerCase();
        if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
        if (period === 'pm' && hour < 12) hour += 12;
        if (period === 'am' && hour === 12) hour = 0;
        return { hour, minute };
    }

    const match24 = raw.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
        const hour = Number(match24[1]);
        const minute = Number(match24[2]);
        if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
        return { hour, minute };
    }

    return null;
}

/**
 * Split a stored 24h time into 12-hour parts for editors.
 * @returns {{ hour12: number, minute: number, period: 'am' | 'pm' }}
 */
export function splitTime12(value, fallback = '08:00') {
    const parsed = parseHourMinute(value) || parseHourMinute(fallback) || {
        hour: 8,
        minute: 0,
    };
    const hour = Math.min(23, Math.max(0, parsed.hour));
    const minute = Math.min(59, Math.max(0, parsed.minute));
    const period = hour >= 12 ? 'pm' : 'am';
    const hour12 = hour % 12 || 12;
    return { hour12, minute, period };
}

/**
 * Build a stored 24h "HH:MM" string from 12-hour editor parts.
 */
export function joinTime12(hour12, minute, period) {
    let hour = Number(hour12);
    let mins = Number(minute);
    if (Number.isNaN(hour) || hour < 1 || hour > 12) {
        hour = 12;
    }
    if (Number.isNaN(mins) || mins < 0 || mins > 59) {
        mins = 0;
    }

    if (period === 'am') {
        hour = hour === 12 ? 0 : hour;
    } else {
        hour = hour === 12 ? 12 : hour + 12;
    }

    return `${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Display helper, e.g. "8:00 am".
 */
export function formatTime12(value) {
    const parsed = parseHourMinute(value);
    if (!parsed) return null;

    const period = parsed.hour >= 12 ? 'pm' : 'am';
    const hour12 = parsed.hour % 12 || 12;
    const minute = String(parsed.minute).padStart(2, '0');
    return `${hour12}:${minute} ${period}`;
}

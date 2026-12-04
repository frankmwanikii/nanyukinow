/** Shared client checks for listing form live field status. */

export const TAGLINE_MAX_WORDS = 20;
export const TAGLINE_MAX_LENGTH = 180;

export function countPlainWords(value) {
    const text = String(value ?? '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!text) {
        return 0;
    }
    return text.split(' ').filter(Boolean).length;
}

export function clampTaglineWords(value, maxWords = TAGLINE_MAX_WORDS) {
    const raw = String(value ?? '');
    const words = raw.trim().split(/\s+/).filter(Boolean);

    if (words.length <= maxWords) {
        return raw.slice(0, TAGLINE_MAX_LENGTH);
    }

    return words.slice(0, maxWords).join(' ').slice(0, TAGLINE_MAX_LENGTH);
}

export function requiredTrimmed(value, message = 'This field is required.') {
    if (!String(value ?? '').trim()) {
        return message;
    }
    return null;
}

export function validateTagline(value) {
    const raw = String(value ?? '');
    if (!raw.trim()) {
        return null;
    }
    if (raw.length > TAGLINE_MAX_LENGTH) {
        return `Short tagline can be at most ${TAGLINE_MAX_LENGTH} characters.`;
    }
    if (countPlainWords(raw) > TAGLINE_MAX_WORDS) {
        return `Short tagline can be at most ${TAGLINE_MAX_WORDS} words.`;
    }
    return null;
}

export function validateEmail(value) {
    const text = String(value ?? '').trim();
    if (!text) {
        return null;
    }
    if (text.length > 120) {
        return 'Email is too long.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
        return 'Enter a valid email address.';
    }
    return null;
}

/** Keep digits only for phone / WhatsApp fields (E.164 max length). */
export function digitsOnlyPhone(value, max = 15) {
    return String(value ?? '')
        .replace(/\D/g, '')
        .slice(0, max);
}

export function validatePhone(value) {
    const text = String(value ?? '').trim();
    if (!text) {
        return null;
    }
    if (!/^\d+$/.test(text)) {
        return 'Use digits only.';
    }
    if (text.length > 15) {
        return 'Phone number is too long.';
    }
    if (text.length < 7) {
        return 'Enter a valid phone number.';
    }
    return null;
}

export function validateWebsite(value) {
    const text = String(value ?? '').trim();
    if (!text) {
        return null;
    }
    if (text.length > 255) {
        return 'Website is too long.';
    }
    const withProtocol = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    try {
        const url = new URL(withProtocol);
        if (!url.hostname.includes('.')) {
            return 'Enter a valid website URL.';
        }
    } catch {
        return 'Enter a valid website URL.';
    }
    return null;
}

/**
 * @param {{ touched?: boolean, error?: string|null, valid?: boolean, showSuccess?: boolean }} opts
 */
export function fieldStatusState({
    touched = false,
    error = null,
    valid = false,
    showSuccess = true,
} = {}) {
    if (error) {
        return { error, success: false };
    }
    if (touched && showSuccess && valid) {
        return { error: null, success: true };
    }
    return { error: null, success: false };
}

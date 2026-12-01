const WA_ME_RE = /^https:\/\/wa\.me\/(2547\d{8})(?:\?.*)?$/i;
const HTTPS_RE = /^https:\/\/.+/i;
const KE_WHATSAPP_RE = /^2547\d{8}$/;

/**
 * Digits-only Kenya WhatsApp number in 2547XXXXXXXX form, or null.
 */
export function normalizeKenyaWhatsapp(value) {
    if (value == null) return null;
    let digits = String(value).replace(/\D/g, '');
    if (!digits) return null;

    if (digits.startsWith('0') && digits.length === 10) {
        digits = `254${digits.slice(1)}`;
    } else if (digits.length === 9 && digits.startsWith('7')) {
        digits = `254${digits}`;
    } else if (digits.startsWith('2540') && digits.length === 13) {
        digits = `254${digits.slice(4)}`;
    }

    return KE_WHATSAPP_RE.test(digits) ? digits : null;
}

export function whatsappBookingHref(phone) {
    const normalized = normalizeKenyaWhatsapp(phone);
    return normalized ? `https://wa.me/${normalized}` : null;
}

/**
 * @returns {{ channel: 'website' | 'whatsapp', website: string, whatsapp: string }}
 */
export function parseBookingLink(value) {
    const raw = String(value || '').trim();
    if (!raw) {
        return { channel: 'website', website: '', whatsapp: '' };
    }

    const waMatch = raw.match(WA_ME_RE);
    if (waMatch) {
        return {
            channel: 'whatsapp',
            website: '',
            whatsapp: waMatch[1],
        };
    }

    if (HTTPS_RE.test(raw)) {
        return {
            channel: 'website',
            website: raw,
            whatsapp: '',
        };
    }

    if (/^[+\d\s()-]+$/.test(raw)) {
        const phone = normalizeKenyaWhatsapp(raw);
        if (phone) {
            return {
                channel: 'whatsapp',
                website: '',
                whatsapp: phone,
            };
        }
    }

    return {
        channel: 'website',
        website: '',
        whatsapp: '',
    };
}

/**
 * Build a stored booking_url, or '' when empty/invalid.
 */
export function serializeBookingLink(channel, website, whatsapp) {
    if (channel === 'whatsapp') {
        return whatsappBookingHref(whatsapp) || '';
    }

    const url = String(website || '').trim();
    if (!url) return '';
    if (!HTTPS_RE.test(url)) return '';
    return url;
}

/**
 * Public-facing href only when valid https website or wa.me booking link.
 */
export function resolveBookingUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return null;

    const waMatch = raw.match(WA_ME_RE);
    if (waMatch) {
        return `https://wa.me/${waMatch[1]}`;
    }

    if (HTTPS_RE.test(raw) && !/^https:\/\/wa\.me\//i.test(raw)) {
        return raw;
    }

    if (/^[+\d\s()-]+$/.test(raw)) {
        const phone = normalizeKenyaWhatsapp(raw);
        if (phone) {
            return `https://wa.me/${phone}`;
        }
    }

    return null;
}

export function bookingLinkError(channel, website, whatsapp) {
    if (channel === 'whatsapp') {
        const raw = String(whatsapp || '').trim();
        if (!raw) return null;
        if (!normalizeKenyaWhatsapp(raw)) {
            return 'Use a Kenya WhatsApp number like 2547XXXXXXXX.';
        }
        return null;
    }

    const raw = String(website || '').trim();
    if (!raw) return null;
    if (/^http:\/\//i.test(raw)) {
        return 'Booking links must start with https://';
    }
    if (!HTTPS_RE.test(raw)) {
        return 'Enter a full booking URL starting with https://';
    }
    return null;
}

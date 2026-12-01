import { plainText } from '@/utils/plainText';

export const SITE_SHARE_LOGO = '/images/logo-on-light.png';

/**
 * Turn a site-relative or absolute media path into an absolute URL for OG tags.
 */
export function absoluteUrl(path) {
    if (path == null) {
        return null;
    }

    const value = String(path).trim();
    if (value === '') {
        return null;
    }

    if (/^https?:\/\//i.test(value)) {
        return value;
    }

    if (typeof window === 'undefined') {
        return value.startsWith('/') ? value : `/${value}`;
    }

    const origin = window.location.origin;
    return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
}

/**
 * Plain-text blurb suitable for meta descriptions and share copy.
 */
export function shareSnippet(value, max = 180) {
    const text = plainText(value);
    if (!text) {
        return '';
    }
    if (text.length <= max) {
        return text;
    }

    const cut = text.slice(0, max - 1);
    const lastSpace = cut.lastIndexOf(' ');
    const trimmed = (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trimEnd();
    return `${trimmed}...`;
}

<?php

namespace App\Support;

use App\Models\Listing;
use Illuminate\Support\Str;

class SocialShareMeta
{
    public const LOGO_PATH = '/images/logo-on-light.png';

    /**
     * Absolute public URL for OG / WhatsApp previews.
     */
    public static function absoluteUrl(?string $path): ?string
    {
        if (! filled($path)) {
            return null;
        }

        $path = trim((string) $path);
        if ($path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return rtrim((string) config('app.url'), '/').'/'.ltrim($path, '/');
    }

    /**
     * Plain-text blurb for og:description / share copy.
     */
    public static function plainSnippet(?string $html, int $max = 180): ?string
    {
        if (! filled($html)) {
            return null;
        }

        $text = html_entity_decode(strip_tags((string) $html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = trim(preg_replace('/\s+/u', ' ', $text) ?? '');

        if ($text === '') {
            return null;
        }

        return Str::limit($text, $max, '...');
    }

    /**
     * Server-rendered share tags for a public listing page.
     *
     * @return array{
     *     title: string,
     *     description: string,
     *     image: string,
     *     url: string,
     *     site_name: string
     * }
     */
    public static function forListing(Listing $listing): array
    {
        $cover = ListingMedia::normalizePublicUrl(
            $listing->image_url ?: $listing->event_poster_url,
        );

        $image = self::absoluteUrl($cover) ?: self::absoluteUrl(self::LOGO_PATH);
        $about = self::plainSnippet($listing->description)
            ?: self::plainSnippet($listing->tagline);
        $title = trim((string) $listing->title) !== ''
            ? (string) $listing->title
            : 'Listing';

        return [
            'title' => $title.' on Nanyuki Now',
            'description' => $about ?: 'Discover this listing on Nanyuki Now.',
            'image' => (string) $image,
            'url' => route('listings.show', $listing->slug),
            'site_name' => 'Nanyuki Now',
        ];
    }
}

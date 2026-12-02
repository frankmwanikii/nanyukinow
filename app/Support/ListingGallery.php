<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ListingGallery
{
    /**
     * Normalize gallery_urls from the form (strings and/or {src,label,kind} objects)
     * and newly uploaded files with optional per-file meta.
     *
     * @param  list<mixed>  $entries
     * @param  list<UploadedFile|null>  $files
     * @param  list<mixed>  $fileMeta
     * @param  list<mixed>  $existingGallery  Current listing gallery; unchanged remotes skip re-import
     * @return list<string|array{src: string, label?: string, kind?: string, caption?: string}>
     */
    public static function fromRequest(
        array $entries,
        array $files = [],
        array $fileMeta = [],
        array $existingGallery = [],
        bool $eventPhotos = false,
    ): array {
        $gallery = [];
        $knownUrls = [];
        foreach ($existingGallery as $existing) {
            $existingUrl = self::entryUrl($existing);
            if ($existingUrl !== null) {
                $knownUrls[$existingUrl] = true;
            }
        }

        foreach ($entries as $entry) {
            if ($eventPhotos && is_array($entry) && (array_key_exists('caption', $entry) || array_key_exists('file_index', $entry))) {
                if (array_key_exists('file_index', $entry)) {
                    $index = $entry['file_index'];
                    if (! is_int($index) || ! isset($files[$index])) {
                        throw ValidationException::withMessages([
                            'gallery_files' => 'Some event photos could not be uploaded. Try adding fewer photos at a time.',
                        ]);
                    }

                    $url = ListingMedia::storeOrFail($files[$index], 'listings/gallery', 'gallery_files');
                    unset($files[$index]);
                } else {
                    $raw = self::entryUrl($entry);
                    $url = ListingMedia::persistPublicUrl(
                        $raw,
                        'listings/gallery',
                        $raw !== null && isset($knownUrls[$raw]) ? $raw : null,
                    );
                }

                if ($url !== null) {
                    $caption = is_string($entry['caption'] ?? null)
                        ? Str::limit(trim($entry['caption']), 160, '')
                        : '';
                    $gallery[] = $caption === '' ? $url : ['src' => $url, 'caption' => $caption];
                }

                continue;
            }

            if (is_string($entry) && trim($entry) !== '') {
                $raw = trim($entry);
                $url = ListingMedia::persistPublicUrl(
                    $raw,
                    'listings/gallery',
                    isset($knownUrls[$raw]) ? $raw : null,
                );
                if ($url) {
                    $gallery[] = $url;
                }

                continue;
            }

            if (! is_array($entry)) {
                continue;
            }

            $src = isset($entry['src']) && is_string($entry['src'])
                ? trim($entry['src'])
                : (isset($entry['url']) && is_string($entry['url']) ? trim($entry['url']) : '');

            $src = ListingMedia::persistPublicUrl(
                $src,
                'listings/gallery',
                ($src !== '' && isset($knownUrls[$src])) ? $src : null,
            ) ?? '';

            if ($src === '') {
                continue;
            }

            $kind = isset($entry['kind']) && is_string($entry['kind']) && trim($entry['kind']) !== ''
                ? trim($entry['kind'])
                : 'exterior';
            $label = isset($entry['label']) && is_string($entry['label']) && trim($entry['label']) !== ''
                ? trim($entry['label'])
                : StayTierFeatures::spaceLabel($kind);

            $gallery[] = [
                'src' => $src,
                'label' => $label,
                'kind' => $kind,
            ];
        }

        foreach (array_values($files) as $index => $file) {
            if (! $file) {
                continue;
            }

            $url = ListingMedia::storeOrFail($file, 'listings/gallery', 'gallery_files');
            $meta = is_array($fileMeta[$index] ?? null) ? $fileMeta[$index] : null;

            if ($meta !== null) {
                $kind = isset($meta['kind']) && is_string($meta['kind']) && trim($meta['kind']) !== ''
                    ? trim($meta['kind'])
                    : 'exterior';
                $label = isset($meta['label']) && is_string($meta['label']) && trim($meta['label']) !== ''
                    ? trim($meta['label'])
                    : StayTierFeatures::spaceLabel($kind);

                // Content-hash storage can reuse one URL for identical bytes. Skip
                // re-appending the same src+kind when a buggy client re-sends a
                // pending File that was already persisted in gallery_urls.
                if (self::containsSrcKind($gallery, $url, $kind)) {
                    continue;
                }

                $gallery[] = [
                    'src' => $url,
                    'label' => $label,
                    'kind' => $kind,
                ];
            } else {
                if (self::containsSrc($gallery, $url)) {
                    continue;
                }

                $gallery[] = $url;
            }
        }

        return $gallery;
    }

    /**
     * Extract a storage URL from a gallery entry (string or object).
     */
    public static function entryUrl(mixed $entry): ?string
    {
        if (is_string($entry) && trim($entry) !== '') {
            return trim($entry);
        }

        if (! is_array($entry)) {
            return null;
        }

        if (isset($entry['src']) && is_string($entry['src']) && trim($entry['src']) !== '') {
            return trim($entry['src']);
        }

        if (isset($entry['url']) && is_string($entry['url']) && trim($entry['url']) !== '') {
            return trim($entry['url']);
        }

        return null;
    }

    /**
     * @param  list<string|array{src?: string, url?: string, kind?: string, label?: string}>  $gallery
     */
    public static function containsSrc(array $gallery, string $url): bool
    {
        foreach ($gallery as $entry) {
            if (self::entryUrl($entry) === $url) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  list<string|array{src?: string, url?: string, kind?: string, label?: string}>  $gallery
     */
    public static function containsSrcKind(array $gallery, string $url, string $kind): bool
    {
        foreach ($gallery as $entry) {
            if (self::entryUrl($entry) !== $url) {
                continue;
            }

            if (is_array($entry)) {
                $entryKind = isset($entry['kind']) && is_string($entry['kind']) && trim($entry['kind']) !== ''
                    ? trim($entry['kind'])
                    : 'exterior';

                if ($entryKind === $kind) {
                    return true;
                }

                continue;
            }

            // Plain URL entries are treated as an untyped match for any kind.
            return true;
        }

        return false;
    }
}

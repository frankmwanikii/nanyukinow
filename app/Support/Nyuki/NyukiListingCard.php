<?php

namespace App\Support\Nyuki;

use App\Models\Listing;
use App\Support\ListingMedia;
use App\Support\ListingPayload;
use Illuminate\Support\Str;

class NyukiListingCard
{
    private const MAX_PHOTOS = 8;

    /** @return array<string, mixed> */
    public static function forListing(Listing $listing, string $photoRequest = ''): array
    {
        $card = ListingPayload::card($listing);
        $photos = [];
        $addPhoto = function (mixed $entry, ?string $label = null) use (&$photos): void {
            if (is_array($entry)) {
                $label = self::label($entry['label'] ?? $entry['title'] ?? null) ?? $label;
                $entry = $entry['src'] ?? $entry['url'] ?? null;
            }

            $src = is_string($entry) ? ListingMedia::normalizePublicUrl($entry) : null;
            if ($src === null || (! preg_match('#^/(?![/\\\\])#', $src) && ! ListingMedia::isRemoteHttpUrl($src))) {
                return;
            }

            if (! isset($photos[$src]) || ($label !== null && in_array($photos[$src]['label'], [null, 'Cover photo'], true))) {
                $photos[$src] = ['src' => $src, 'label' => $label];
            }
        };

        $addPhoto($card['eventPoster'] ?? $card['image'], 'Cover photo');

        foreach ((array) $listing->gallery as $entry) {
            if (is_array($entry) && is_array($entry['images'] ?? null)) {
                $label = self::label($entry['label'] ?? $entry['title'] ?? null);
                foreach ($entry['images'] as $image) {
                    $addPhoto($image, $label);
                }
            } else {
                $addPhoto($entry);
            }
        }

        if ($card['categoryKey'] === 'stay') {
            foreach ((array) ($listing->details['room_types'] ?? []) as $room) {
                if (! is_array($room)) {
                    continue;
                }

                $label = self::label($room['title'] ?? $room['name'] ?? $room['label'] ?? null);
                foreach ((array) ($room['images'] ?? $room['image'] ?? []) as $image) {
                    $addPhoto($image, $label);
                }
            }
        }

        if (preg_match_all('/\b(bedrooms?|rooms?|bathrooms?|kitchens?|living rooms?|dining rooms?|balcon(?:y|ies)|pools?|gardens?|outdoors?)\b/iu', $photoRequest, $requested)) {
            $terms = array_map(fn (string $term) => Str::singular(Str::lower($term)), $requested[0]);
            uasort($photos, fn (array $first, array $second) => self::matches($second['label'], $terms) <=> self::matches($first['label'], $terms));
        }

        return [
            ...$card,
            'href' => route('listings.show', $listing->slug, absolute: false),
            'source' => 'Nanyuki Now listing',
            'listingUpdatedAt' => $listing->updated_at?->copy()->setTimezone('Africa/Nairobi')->format('j M Y'),
            'photos' => array_values(array_slice($photos, 0, self::MAX_PHOTOS)),
        ];
    }

    private static function label(mixed $label): ?string
    {
        if (! is_string($label)) {
            return null;
        }

        $label = trim(strip_tags($label));

        return $label === '' ? null : Str::limit($label, 96);
    }

    /** @param list<string> $terms */
    private static function matches(?string $label, array $terms): bool
    {
        return $label !== null && Str::contains(Str::lower($label), $terms);
    }
}

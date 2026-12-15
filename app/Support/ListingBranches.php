<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Extra physical locations for a listing (second branch, outlet, office).
 * The primary pin stays on latitude / longitude / address.
 */
final class ListingBranches
{
    public const MAX = 10;

    /**
     * @return array<string, array<int, string>>
     */
    public static function rules(): array
    {
        return [
            'branches' => ['nullable', 'array', 'max:'.self::MAX],
            'branches.*.label' => ['nullable', 'string', 'max:80'],
            'branches.*.location' => ['nullable', 'string', 'max:120'],
            'branches.*.address' => ['nullable', 'string', 'max:255'],
            'branches.*.latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'branches.*.longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ];
    }

    /**
     * Keep entries that have a full pin, an address, or an area. Drops blank rows.
     *
     * @return list<array{label: string|null, location: string|null, address: string|null, latitude: float|null, longitude: float|null}>|null
     */
    public static function normalize(mixed $branches): ?array
    {
        if (is_string($branches)) {
            $branches = json_decode($branches, true);
        }

        if (! is_array($branches)) {
            return null;
        }

        $normalized = [];
        foreach ($branches as $branch) {
            if (! is_array($branch)) {
                continue;
            }

            $latitude = self::coordinate($branch['latitude'] ?? null, 90);
            $longitude = self::coordinate($branch['longitude'] ?? null, 180);
            if ($latitude === null || $longitude === null) {
                $latitude = null;
                $longitude = null;
            }

            $address = self::text($branch['address'] ?? null, 255);
            $location = self::text($branch['location'] ?? null, 120);
            if ($address === null && $latitude === null && $location === null) {
                continue;
            }

            $normalized[] = [
                'label' => self::text($branch['label'] ?? null, 80),
                'location' => $location,
                'address' => $address,
                'latitude' => $latitude,
                'longitude' => $longitude,
            ];

            if (count($normalized) >= self::MAX) {
                break;
            }
        }

        return $normalized === [] ? null : $normalized;
    }

    private static function coordinate(mixed $value, int $limit): ?float
    {
        if ($value === null || $value === '' || ! is_numeric($value)) {
            return null;
        }

        $float = (float) $value;

        return abs($float) <= $limit ? $float : null;
    }

    private static function text(mixed $value, int $limit): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : Str::limit($trimmed, $limit, '');
    }
}

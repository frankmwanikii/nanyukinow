<?php

namespace App\Support;

use App\Models\Listing;
use Illuminate\Support\Facades\Cache;

class CuisineSuggestions
{
    private const CACHE_KEY = 'cuisine_suggestions.discovered';

    private const CACHE_TTL_SECONDS = 300;

    /**
     * Distinct cuisine / specialty tags already used on Eat & Drink listings.
     * Popular defaults stay in the frontend; this list supplies extras from the DB.
     *
     * @return list<string>
     */
    public static function discovered(): array
    {
        return Cache::remember(self::CACHE_KEY, self::CACHE_TTL_SECONDS, function () {
            $counts = [];

            Listing::query()
                ->whereHas('category', function ($query): void {
                    $query->whereIn('slug', ['eatDrink', 'eat-drink']);
                })
                ->whereNotNull('details')
                ->select(['id', 'details'])
                ->orderBy('id')
                ->chunkById(200, function ($listings) use (&$counts): void {
                    foreach ($listings as $listing) {
                        foreach (self::tagsFromDetails($listing->details) as $tag) {
                            $key = mb_strtolower($tag);
                            if (! isset($counts[$key])) {
                                $counts[$key] = ['name' => $tag, 'count' => 0];
                            }
                            $counts[$key]['count']++;
                        }
                    }
                });

            uasort($counts, function (array $a, array $b): int {
                $byCount = $b['count'] <=> $a['count'];
                if ($byCount !== 0) {
                    return $byCount;
                }

                return strcasecmp($a['name'], $b['name']);
            });

            return array_values(array_map(
                fn (array $row): string => $row['name'],
                $counts,
            ));
        });
    }

    public static function forgetCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @param  array<string, mixed>|null  $details
     * @return list<string>
     */
    public static function tagsFromDetails(?array $details): array
    {
        if ($details === null || ! array_key_exists('cuisine', $details)) {
            return [];
        }

        $cuisine = $details['cuisine'];
        $tags = [];

        if (is_array($cuisine)) {
            foreach ($cuisine as $item) {
                if (is_string($item) && trim($item) !== '') {
                    $tags[] = trim($item);
                }
            }
        } elseif (is_string($cuisine) && trim($cuisine) !== '') {
            foreach (preg_split('/[,|]+/', $cuisine) ?: [] as $part) {
                $trimmed = trim($part);
                if ($trimmed !== '') {
                    $tags[] = $trimmed;
                }
            }
        }

        return array_values(array_unique($tags));
    }
}

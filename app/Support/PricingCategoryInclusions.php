<?php

namespace App\Support;

use App\Models\PricingPlan;

/**
 * Default public pricing-card inclusion bullets per category and plan key.
 * Admins edit these per tier in the pricing dashboard; this seeds defaults.
 */
class PricingCategoryInclusions
{
    /**
     * Legacy generic bullets used before category-specific lists were stored.
     *
     * @return array<string, list<string>>
     */
    public static function legacyGeneric(): array
    {
        return [
            Membership::FREE => [
                '1 free listing',
                'Basic listing profile',
                'Appear in search & explore',
                'Phone number',
                'One primary photo',
                'Community reviews',
            ],
            Membership::STANDARD => [
                'Up to 3 listings',
                'Everything in Free',
                'Featured badge on cards',
                'Priority placement in category feeds',
                'Photo gallery (up to 8 images)',
                'Highlighted in featured collections',
            ],
            Membership::PREMIUM => [
                'Up to 10 listings',
                'Everything in Standard',
                'Premium badge on cards',
                'Top-of-feed priority boost',
                'Extended gallery & rich media',
                'Homepage & story callouts (when available)',
                'Priority support for listing updates',
            ],
        ];
    }

    /**
     * @return array<string, array<string, list<string>>>
     */
    public static function all(): array
    {
        return [
            'eatDrink' => [
                Membership::FREE => [
                    'Title, logo, cover, area & address',
                    'Description up to 150 words',
                    'Tagline',
                    'Hours, amenities & price level',
                    'Up to 5 cuisine & specialty tags',
                    'Photo gallery with 3 photos',
                    'Phone number',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Up to 10 cuisine & specialty tags',
                    'Photo gallery with 10 photos',
                    'Map pin',
                    'Menus with 5 pages and 5 images each',
                    'Payments, dietary & delivery options',
                    'Email, website, WhatsApp & social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Unlimited cuisine & specialty tags',
                    'Photo gallery with 30 photos',
                    'Menus with 15 pages and 15 images each',
                    'Video preview',
                    'Booking / reservation link',
                    'Deals, live music, avg meal, capacity & dress code',
                ],
            ],
            'stay' => [
                Membership::FREE => [
                    'Title, logo, cover, area & address',
                    'Description up to 150 words',
                    'Tagline',
                    'Guests, rooms, room types, beds & baths',
                    'Phone & email',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Map pin',
                    'Room-by-room photo gallery with 15 photos per space',
                    'Check-in/out, nightly rate & meal plan',
                    'Amenities, house rules, payments & cancellation',
                    'WhatsApp, website & social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Room-by-room photo gallery with 30 photos per space',
                    'Video preview',
                    'Booking link',
                    'Activities, seasonal offers, nearby attractions & host profile',
                ],
            ],
            'thingsToDo' => [
                Membership::FREE => [
                    'Title, cover, area & address',
                    'Description up to 150 words',
                    'Duration, difficulty & pricing options',
                    'Hours & phone',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Tagline',
                    'Map pin',
                    'Min age, group size, included & what to bring',
                    'Photo gallery with 8 photos',
                    'Logo, amenities & payments',
                    'Email & social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Photo gallery with 30 photos',
                    'Video preview',
                    'WhatsApp, website & extra links',
                    'Booking link & deals',
                ],
            ],
            'services' => [
                Membership::FREE => [
                    'Title, cover, area & address',
                    'Description up to 150 words',
                    'Service area, offerings & pricing from',
                    'Hours & phone',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Tagline',
                    'Map pin',
                    'Up to 5 portfolio items',
                    'Photo gallery with 8 photos',
                    'Logo, amenities, payments, email & social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Up to 25 portfolio items',
                    'Photo gallery with 30 photos',
                    'Video preview',
                    'WhatsApp, website & extra links',
                    'Booking link & deals',
                ],
            ],
            'shopping' => [
                Membership::FREE => [
                    'Title, cover, area & address',
                    'Description up to 150 words',
                    'Hours, price level & phone',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Tagline',
                    'Specialty, brands, delivery & return policy',
                    'Map pin',
                    'Up to 5 products and 5 photos each',
                    'Photo gallery with 5 photos',
                    'Logo, amenities, payments, email & social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Up to 50 products and unlimited photos each',
                    'Photo gallery with 50 photos',
                    'Video preview',
                    'WhatsApp, website & extra links',
                    'WhatsApp catalogue, online store, price list & deals',
                ],
            ],
            'properties' => [
                Membership::FREE => [
                    'Title, cover, area & address',
                    'Description up to 150 words',
                    'Property type, bedrooms, bathrooms & price',
                    'Phone number',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Tagline',
                    'Map pin',
                    'Size, furnished, parking, year built & highlights',
                    'Photo gallery with 10 photos',
                    'Amenities, payments, agent & email / social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Photo gallery with 40 photos',
                    'Video preview',
                    'WhatsApp, website & extra links',
                    'Virtual tour, floor plan & enquiry link',
                ],
            ],
            'events' => [
                Membership::FREE => [
                    'Title, cover, area & address',
                    'Description up to 150 words',
                    'Organiser, date/time & venue',
                    'Phone number',
                ],
                Membership::STANDARD => [
                    'Everything in Free',
                    'Featured badge',
                    'Unlimited description',
                    'Tagline',
                    'Map pin',
                    'Age limit, doors open & dress code',
                    'Up to 10 items',
                    'Ticket prices',
                    'Photo gallery with 8 photos',
                    'Logo, amenities, payments, email & social',
                ],
                Membership::PREMIUM => [
                    'Everything in Standard',
                    'Premium badge',
                    'Up to 40 items',
                    'Photo gallery with 30 photos',
                    'Video preview',
                    'WhatsApp, website & extra links',
                    'Up to 20 sponsors',
                    'Ticket purchase link',
                ],
            ],
        ];
    }

    /**
     * @return list<string>|null
     */
    public static function for(string $categoryKey, string $planKey): ?array
    {
        $categoryKey = CategoryKey::fromSlug($categoryKey) ?? $categoryKey;
        $planKey = Membership::normalize($planKey);
        $all = self::all();

        return $all[$categoryKey][$planKey] ?? null;
    }

    /**
     * @param  list<string>|null  $inclusions
     */
    public static function matchesLegacyGeneric(?array $inclusions, string $planKey): bool
    {
        $legacy = self::legacyGeneric()[Membership::normalize($planKey)] ?? null;
        if ($legacy === null || ! is_array($inclusions)) {
            return false;
        }

        return array_values($inclusions) === array_values($legacy);
    }

    /**
     * Replace empty or legacy generic inclusion lists with category-specific defaults.
     * Custom admin edits are left untouched.
     */
    public static function syncStoredPlans(): int
    {
        $updated = 0;

        PricingPlan::query()->each(function (PricingPlan $plan) use (&$updated): void {
            $categoryDefaults = self::for(
                (string) $plan->category_key,
                (string) $plan->key,
            );

            if ($categoryDefaults === null) {
                return;
            }

            $current = array_values($plan->inclusions ?? []);

            if ($current === array_values($categoryDefaults)) {
                return;
            }

            if ($current !== [] && ! self::matchesLegacyGeneric($current, (string) $plan->key)) {
                return;
            }

            $plan->forceFill(['inclusions' => $categoryDefaults])->save();
            $updated++;
        });

        return $updated;
    }
}

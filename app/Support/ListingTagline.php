<?php

namespace App\Support;

use Closure;

/**
 * Shared limits for listing short taglines (hero subtitle).
 */
final class ListingTagline
{
    public const MAX_WORDS = 20;

    public const MAX_LENGTH = 180;

    /**
     * @return array<int, string|Closure>
     */
    public static function rules(): array
    {
        return [
            'nullable',
            'string',
            'max:'.self::MAX_LENGTH,
            function (string $attribute, mixed $value, Closure $fail): void {
                if (! is_string($value) || trim($value) === '') {
                    return;
                }

                if (ListingTierSupport::wordCount($value) > self::MAX_WORDS) {
                    $fail('Short tagline can be at most '.self::MAX_WORDS.' words.');
                }
            },
        ];
    }
}

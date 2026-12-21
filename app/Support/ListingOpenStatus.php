<?php

namespace App\Support;

use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Whether a listing is open right now from its hours rows.
 * Returns null when hours are missing or today is unset.
 */
class ListingOpenStatus
{
    private const TIMEZONE = 'Africa/Nairobi';

    /**
     * @param  list<mixed>|null  $hours
     */
    public static function isOpenNow(?array $hours, ?Carbon $now = null): ?bool
    {
        if (! is_array($hours) || $hours === []) {
            return null;
        }

        $now ??= now(self::TIMEZONE);
        $todayName = Str::lower($now->format('l'));
        $todayRow = null;

        foreach ($hours as $row) {
            if (! is_array($row)) {
                continue;
            }

            $day = Str::lower(trim((string) ($row['day'] ?? '')));
            if ($day === $todayName) {
                $todayRow = $row;
                break;
            }
        }

        if ($todayRow === null) {
            return null;
        }

        if (filter_var($todayRow['closed'] ?? false, FILTER_VALIDATE_BOOL)) {
            return false;
        }

        if (Str::lower(trim((string) ($todayRow['open'] ?? ''))) === 'closed') {
            return false;
        }

        $openMins = self::clockMinutes($todayRow['open'] ?? null);
        $closeMins = self::clockMinutes($todayRow['close'] ?? null);

        if ($openMins === null || $closeMins === null || $openMins === $closeMins) {
            // Explicitly open today but without usable times → unknown.
            if (($todayRow['closed'] ?? null) === false || filled($todayRow['open'] ?? null)) {
                return null;
            }

            return null;
        }

        $nowMins = ($now->hour * 60) + $now->minute;

        // Same-day window: 8:00 – 22:00
        if ($closeMins > $openMins) {
            return $nowMins >= $openMins && $nowMins < $closeMins;
        }

        // Overnight window: 22:00 – 02:00
        return $nowMins >= $openMins || $nowMins < $closeMins;
    }

    private static function clockMinutes(mixed $time): ?int
    {
        if (! is_string($time) || ! preg_match('/^\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*$/i', $time, $match)) {
            return null;
        }

        $hours = (int) $match[1];
        $minutes = (int) ($match[2] ?? 0);
        $period = Str::lower($match[3] ?? '');

        if ($period !== '') {
            if ($hours < 1 || $hours > 12) {
                return null;
            }

            return (($hours % 12) + ($period === 'pm' ? 12 : 0)) * 60 + $minutes;
        }

        if ($hours > 24 || ($hours === 24 && $minutes > 0)) {
            return null;
        }

        return $hours * 60 + $minutes;
    }
}

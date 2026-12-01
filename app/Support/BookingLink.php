<?php

namespace App\Support;

class BookingLink
{
    /**
     * Normalize a booking_url detail into a safe https website or wa.me link.
     */
    public static function normalize(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $raw = trim($value);
        if ($raw === '') {
            return null;
        }

        if (preg_match('#^https://wa\.me/(2547\d{8})(?:\?.*)?$#i', $raw, $matches) === 1) {
            return 'https://wa.me/'.$matches[1];
        }

        if (preg_match('#^https://.+#i', $raw) === 1) {
            return $raw;
        }

        // Phone inputs only. Reject prose that happens to contain a number.
        if (preg_match('/^[+\d\s()-]+$/', $raw) === 1) {
            $phone = self::normalizeKenyaWhatsapp($raw);
            if ($phone !== null) {
                return 'https://wa.me/'.$phone;
            }
        }

        return null;
    }

    /**
     * Digits-only Kenya WhatsApp number in 2547XXXXXXXX form.
     */
    public static function normalizeKenyaWhatsapp(mixed $value): ?string
    {
        if (! is_string($value) && ! is_numeric($value)) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', (string) $value) ?: '';
        if ($digits === '') {
            return null;
        }

        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            $digits = '254'.substr($digits, 1);
        } elseif (strlen($digits) === 9 && str_starts_with($digits, '7')) {
            $digits = '254'.$digits;
        } elseif (str_starts_with($digits, '2540') && strlen($digits) === 13) {
            $digits = '254'.substr($digits, 4);
        }

        return preg_match('/^2547\d{8}$/', $digits) === 1 ? $digits : null;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function normalizePayload(array $payload): array
    {
        $details = $payload['details'] ?? null;
        if (! is_array($details) || ! array_key_exists('booking_url', $details)) {
            return $payload;
        }

        $normalized = self::normalize($details['booking_url'] ?? null);
        if ($normalized === null) {
            unset($details['booking_url']);
        } else {
            $details['booking_url'] = $normalized;
        }

        $payload['details'] = $details === [] ? null : $details;

        return $payload;
    }
}

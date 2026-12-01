<?php

namespace Tests\Unit;

use App\Support\BookingLink;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class BookingLinkTest extends TestCase
{
    #[DataProvider('validWebsiteProvider')]
    public function test_it_keeps_https_website_urls(string $input, string $expected): void
    {
        $this->assertSame($expected, BookingLink::normalize($input));
    }

    /**
     * @return array<string, array{0: string, 1: string}>
     */
    public static function validWebsiteProvider(): array
    {
        return [
            'airbnb' => ['https://airbnb.com/rooms/1', 'https://airbnb.com/rooms/1'],
            'booking' => ['https://book.lodge.test', 'https://book.lodge.test'],
        ];
    }

    #[DataProvider('validWhatsappProvider')]
    public function test_it_normalizes_kenya_whatsapp_numbers(string $input, string $expected): void
    {
        $this->assertSame($expected, BookingLink::normalize($input));
    }

    /**
     * @return array<string, array{0: string, 1: string}>
     */
    public static function validWhatsappProvider(): array
    {
        return [
            'e164' => ['254712345678', 'https://wa.me/254712345678'],
            'local_zero' => ['0712345678', 'https://wa.me/254712345678'],
            'nine_digit' => ['712345678', 'https://wa.me/254712345678'],
            'wa_me' => ['https://wa.me/254712345678', 'https://wa.me/254712345678'],
            'plus_spaces' => ['+254 712 345 678', 'https://wa.me/254712345678'],
        ];
    }

    #[DataProvider('invalidProvider')]
    public function test_it_rejects_invalid_booking_values(mixed $input): void
    {
        $this->assertNull(BookingLink::normalize($input));
    }

    /**
     * @return array<string, array{0: mixed}>
     */
    public static function invalidProvider(): array
    {
        return [
            'http' => ['http://book.example.com'],
            'prose' => ['Reach us on call/ Whatsapp 0790092541'],
            'landline_style' => ['254620000000'],
            'empty' => [''],
            'null' => [null],
        ];
    }

    public function test_normalize_payload_clears_invalid_booking_url(): void
    {
        $payload = BookingLink::normalizePayload([
            'details' => [
                'booking_url' => 'Reach us on WhatsApp',
                'nightly_rate' => 'KES 2500',
            ],
        ]);

        $this->assertArrayNotHasKey('booking_url', $payload['details']);
        $this->assertSame('KES 2500', $payload['details']['nightly_rate']);
    }

    public function test_normalize_payload_stores_whatsapp_booking_url(): void
    {
        $payload = BookingLink::normalizePayload([
            'details' => [
                'booking_url' => '0790092541',
            ],
        ]);

        $this->assertSame('https://wa.me/254790092541', $payload['details']['booking_url']);
    }
}

<?php

namespace Tests\Unit;

use App\Support\ListingOpenStatus;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ListingOpenStatusTest extends TestCase
{
    #[Test]
    public function it_returns_null_when_hours_are_missing(): void
    {
        $this->assertNull(ListingOpenStatus::isOpenNow(null));
        $this->assertNull(ListingOpenStatus::isOpenNow([]));
    }

    #[Test]
    public function it_detects_open_and_closed_same_day_windows(): void
    {
        $hours = [
            [
                'day' => 'Monday',
                'open' => '09:00',
                'close' => '17:00',
                'closed' => false,
            ],
        ];

        $openAt = Carbon::parse('2026-03-16 10:30:00', 'Africa/Nairobi');
        $closedAt = Carbon::parse('2026-03-16 18:00:00', 'Africa/Nairobi');

        $this->assertTrue(ListingOpenStatus::isOpenNow($hours, $openAt));
        $this->assertFalse(ListingOpenStatus::isOpenNow($hours, $closedAt));
    }

    #[Test]
    public function it_handles_overnight_windows(): void
    {
        $hours = [
            [
                'day' => 'Friday',
                'open' => '22:00',
                'close' => '02:00',
                'closed' => false,
            ],
        ];

        $late = Carbon::parse('2026-03-20 23:15:00', 'Africa/Nairobi');
        $afterMidnight = Carbon::parse('2026-03-21 01:15:00', 'Africa/Nairobi');
        $daytime = Carbon::parse('2026-03-20 15:00:00', 'Africa/Nairobi');

        $this->assertTrue(ListingOpenStatus::isOpenNow($hours, $late));
        // Saturday row is missing, so Friday overnight after midnight is unknown.
        $this->assertNull(ListingOpenStatus::isOpenNow($hours, $afterMidnight));
        $this->assertFalse(ListingOpenStatus::isOpenNow($hours, $daytime));
    }

    #[Test]
    public function it_returns_false_when_today_is_marked_closed(): void
    {
        $hours = [
            [
                'day' => 'Tuesday',
                'open' => '',
                'close' => '',
                'closed' => true,
            ],
        ];

        $now = Carbon::parse('2026-03-17 12:00:00', 'Africa/Nairobi');

        $this->assertFalse(ListingOpenStatus::isOpenNow($hours, $now));
    }
}

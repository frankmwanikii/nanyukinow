<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use App\Support\ListingPayload;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ListingCardPayloadTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function card_payload_includes_open_status_venue_and_price_signals(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-03-16 11:00:00', 'Africa/Nairobi'));

        $category = Category::query()->firstOrCreate(
            ['slug' => 'eat-drink'],
            ['name' => 'Eat & Drink', 'sort_order' => 1],
        );

        $listing = Listing::query()->create([
            'user_id' => User::factory()->create()->id,
            'category_id' => $category->id,
            'title' => 'Cafe Signal',
            'slug' => 'cafe-signal-'.uniqid(),
            'location' => 'Nanyuki',
            'venue' => 'Town centre',
            'price_range' => '$$',
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'published_at' => now(),
            'hours' => [
                [
                    'day' => 'Monday',
                    'open' => '08:00',
                    'close' => '18:00',
                    'closed' => false,
                ],
            ],
        ]);

        $payload = ListingPayload::card($listing->fresh(['category']));

        $this->assertTrue($payload['isOpen']);
        $this->assertSame('$$', $payload['price_range']);
        $this->assertSame('Town centre', $payload['venue']);

        Carbon::setTestNow();
    }

    #[Test]
    public function inertia_shares_liked_listing_ids_from_session(): void
    {
        $category = Category::query()->firstOrCreate(
            ['slug' => 'eat-drink'],
            ['name' => 'Eat & Drink', 'sort_order' => 1],
        );

        $listing = Listing::query()->create([
            'user_id' => User::factory()->create()->id,
            'category_id' => $category->id,
            'title' => 'Liked Spot',
            'slug' => 'liked-spot-'.uniqid(),
            'location' => 'Nanyuki',
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'published_at' => now(),
            'likes_count' => 0,
        ]);

        $this->withSession(['liked_listing_ids' => [$listing->id]])
            ->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('likedListingIds', fn ($ids) => in_array(
                    $listing->id,
                    collect($ids)->map(fn ($id) => (int) $id)->all(),
                    true,
                )));
    }
}

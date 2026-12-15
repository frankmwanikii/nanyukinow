<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminListingTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_listing_with_expiry(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.listings.store'), [
                'title' => 'Mount Kenya Lodge',
                'slug' => 'mount-kenya-lodge',
                'category_id' => $category->id,
                'status' => 'published',
                'tier' => 'featured',
                'claim_status' => 'unclaimed',
                'is_published' => true,
                'is_featured' => true,
                'is_trending' => false,
                'priority' => 2,
                'expires_at' => now()->addMonth()->format('Y-m-d H:i:s'),
                'gallery' => ['https://example.com/a.jpg'],
                'amenities' => ['WiFi', 'Parking'],
            ])
            ->assertRedirect();

        $listing = Listing::query()->where('slug', 'mount-kenya-lodge')->first();

        $this->assertNotNull($listing);
        $this->assertTrue($listing->is_featured);
        $this->assertEquals('featured', $listing->tier);
        $this->assertSame(2, $listing->priority);
        $this->assertNotNull($listing->expires_at);
    }

    public function test_admin_priority_and_plan_stay_in_sync(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Eat & Drink',
            'slug' => 'eatDrink',
            'sort_order' => 1,
        ]);

        $listing = Listing::query()->create([
            'title' => 'Frayo',
            'slug' => 'frayo',
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'featured',
            'claim_status' => 'claimed',
            'is_published' => true,
            'is_featured' => true,
            'priority' => 2,
        ]);

        // Priority 4 = Promoted keeps the current plan.
        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing), [
                'title' => 'Frayo',
                'slug' => 'frayo',
                'category_id' => $category->id,
                'status' => 'published',
                'tier' => 'featured',
                'claim_status' => 'claimed',
                'is_published' => true,
                'is_featured' => true,
                'is_trending' => false,
                'priority' => 4,
            ])
            ->assertRedirect();

        $listing->refresh();
        $this->assertSame(4, $listing->priority);
        $this->assertSame('featured', $listing->tier);

        // Priority 3 upgrades plan to Premium.
        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing), [
                'title' => 'Frayo',
                'slug' => 'frayo',
                'category_id' => $category->id,
                'status' => 'published',
                'tier' => 'featured',
                'claim_status' => 'claimed',
                'is_published' => true,
                'is_featured' => true,
                'is_trending' => false,
                'priority' => 3,
            ])
            ->assertRedirect();

        $listing->refresh();
        $this->assertSame(3, $listing->priority);
        $this->assertSame('premium', $listing->tier);
        $this->assertTrue($listing->is_featured);

        // Priority 1 downgrades plan to Free.
        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing), [
                'title' => 'Frayo',
                'slug' => 'frayo',
                'category_id' => $category->id,
                'status' => 'published',
                'tier' => 'premium',
                'claim_status' => 'claimed',
                'is_published' => true,
                'is_featured' => true,
                'is_trending' => false,
                'priority' => 1,
            ])
            ->assertRedirect();

        $listing->refresh();
        $this->assertSame(1, $listing->priority);
        $this->assertSame('free', $listing->tier);
        $this->assertFalse($listing->is_featured);
    }

    public function test_admin_listings_index_filters_expired(): void
    {
        $admin = User::factory()->admin()->create();

        Listing::query()->create([
            'title' => 'Expired Spot',
            'slug' => 'expired-spot',
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'expires_at' => now()->subDay(),
        ]);

        Listing::query()->create([
            'title' => 'Fresh Spot',
            'slug' => 'fresh-spot',
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'expires_at' => now()->addMonth(),
        ]);

        $this->actingAsAdmin($admin)
            ->get(route('admin.listings.index', ['expiry' => 'expired']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Listings/Index')
                ->has('listings.data', 1)
                ->where('listings.data.0.slug', 'expired-spot'));
    }

    public function test_promoted_tier_filter_returns_only_promoted_listings_across_plans(): void
    {
        foreach ([
            ['promoted-free', 'free', 4],
            ['promoted-premium', 'premium', 4],
            ['regular-premium', 'premium', 3],
        ] as [$slug, $tier, $priority]) {
            Listing::query()->create([
                'title' => $slug,
                'slug' => $slug,
                'tier' => $tier,
                'priority' => $priority,
            ]);
        }

        $this->actingAsAdmin($this->adminUser())
            ->get(route('admin.listings.index', ['tier' => 'promoted']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('tiers', fn ($tiers) => $tiers->contains('promoted'))
                ->where('filters.tier', 'promoted')
                ->where('listings.data', fn ($rows) => $rows->pluck('slug')->sort()->values()->all() === [
                    'promoted-free', 'promoted-premium',
                ]));
    }

    public function test_admin_listings_index_includes_owners_for_bulk_assign(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->create(['name' => 'Amina Otieno', 'email' => 'amina@example.com']);

        $this->actingAsAdmin($admin)
            ->get(route('admin.listings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Listings/Index')
                ->has('owners')
                ->where('owners', fn ($owners) => collect($owners)->contains(
                    fn ($owner) => ($owner['email'] ?? null) === 'amina@example.com',
                )));
    }

    public function test_admin_can_bulk_assign_listings_to_one_user(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create(['name' => 'Jane Wanjiru']);
        $category = Category::query()->first()
            ?? Category::query()->create([
                'name' => 'Stay',
                'slug' => 'stay-bulk-assign-'.uniqid(),
                'sort_order' => 1,
            ]);

        $suffix = uniqid();
        $first = Listing::query()->create([
            'title' => 'Lodge One',
            'slug' => 'lodge-one-'.$suffix,
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'user_id' => null,
        ]);
        $second = Listing::query()->create([
            'title' => 'Lodge Two',
            'slug' => 'lodge-two-'.$suffix,
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'user_id' => null,
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.listings.bulk'), [
                'ids' => [$first->id, $second->id],
                'action' => 'assign',
                'user_id' => $owner->id,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertSame($owner->id, $first->fresh()->user_id);
        $this->assertSame($owner->id, $second->fresh()->user_id);
    }

    public function test_bulk_assign_requires_user_id(): void
    {
        $admin = User::factory()->admin()->create();
        $listing = Listing::query()->create([
            'title' => 'Unowned Spot',
            'slug' => 'unowned-spot-'.uniqid(),
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
        ]);

        $this->actingAsAdmin($admin)
            ->from(route('admin.listings.index'))
            ->post(route('admin.listings.bulk'), [
                'ids' => [$listing->id],
                'action' => 'assign',
            ])
            ->assertRedirect(route('admin.listings.index'))
            ->assertSessionHasErrors('user_id');
    }

    public function test_admin_can_bulk_move_listings_to_another_tier(): void
    {
        $admin = User::factory()->admin()->create();
        $suffix = uniqid();
        $free = Listing::query()->create([
            'title' => 'Free Cafe',
            'slug' => 'free-cafe-'.$suffix,
            'status' => 'published',
            'tier' => 'free',
            'priority' => 1,
            'is_featured' => false,
            'claim_status' => 'unclaimed',
            'is_published' => true,
        ]);
        $promoted = Listing::query()->create([
            'title' => 'Promoted Lodge',
            'slug' => 'promoted-lodge-'.$suffix,
            'status' => 'published',
            'tier' => 'free',
            'priority' => 4,
            'is_featured' => false,
            'claim_status' => 'unclaimed',
            'is_published' => true,
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.listings.bulk'), [
                'ids' => [$free->id, $promoted->id],
                'action' => 'tier',
                'tier' => 'premium',
            ])
            ->assertRedirect()
            ->assertSessionHas('success', '2 listings moved to Premium.');

        $free->refresh();
        $promoted->refresh();

        $this->assertSame('premium', $free->tier);
        $this->assertSame(3, (int) $free->priority);
        $this->assertTrue((bool) $free->is_featured);
        $this->assertSame('premium', $promoted->tier);
        $this->assertSame(4, (int) $promoted->priority);
        $this->assertTrue((bool) $promoted->is_featured);
    }

    public function test_bulk_tier_change_rejects_unknown_tier(): void
    {
        $admin = User::factory()->admin()->create();
        $listing = Listing::query()->create([
            'title' => 'Tierless Spot',
            'slug' => 'tierless-spot-'.uniqid(),
            'status' => 'published',
            'tier' => 'free',
            'claim_status' => 'unclaimed',
            'is_published' => true,
        ]);

        $this->actingAsAdmin($admin)
            ->from(route('admin.listings.index'))
            ->post(route('admin.listings.bulk'), [
                'ids' => [$listing->id],
                'action' => 'tier',
                'tier' => 'promoted',
            ])
            ->assertRedirect(route('admin.listings.index'))
            ->assertSessionHasErrors('tier');

        $this->assertSame('free', $listing->fresh()->tier);
    }

    public function test_admin_free_draft_keeps_logo_gallery_and_can_reinstate_premium(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Shopping',
            'slug' => 'shopping',
            'sort_order' => 1,
        ]);

        $suffix = uniqid();
        $listing = Listing::query()->create([
            'title' => 'Cedar Crafts',
            'slug' => 'cedar-crafts-'.$suffix,
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'premium',
            'priority' => 3,
            'is_featured' => true,
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'logo_url' => '/storage/listings/logos/cedar.webp',
            'image_url' => '/storage/listings/covers/cedar.webp',
            'gallery' => [
                '/storage/listings/gallery/a.webp',
                '/storage/listings/gallery/b.webp',
                '/storage/listings/gallery/c.webp',
            ],
            'tagline' => 'Handmade goods',
            'email' => 'shop@example.com',
            'whatsapp' => '0712345678',
            'website' => 'https://example.com',
            'details' => [
                'specialty' => 'Crafts',
                'products' => [['name' => 'Bowl', 'currency' => 'KES']],
            ],
        ]);

        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing->slug), [
                'title' => $listing->title,
                'slug' => $listing->slug,
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'city' => 'Nanyuki',
                'description' => '<p>'.implode(' ', array_fill(0, 40, 'craft')).'</p>',
                'status' => 'published',
                'tier' => 'free',
                'claim_status' => 'unclaimed',
                'is_published' => true,
                'is_featured' => false,
                'is_trending' => false,
                'priority' => 1,
                'logo_url' => $listing->logo_url,
                'image_url' => $listing->image_url,
                'gallery_urls' => $listing->gallery,
                'tagline' => $listing->tagline,
                'email' => $listing->email,
                'whatsapp' => $listing->whatsapp,
                'website' => $listing->website,
                'details' => $listing->details,
                'amenities' => ['parking'],
                'social_links' => [
                    'instagram' => 'https://instagram.com/cedar',
                    'links' => [],
                ],
            ])
            ->assertRedirect();

        $free = $listing->fresh();
        $this->assertSame('free', $free->tier);
        $this->assertSame('/storage/listings/logos/cedar.webp', $free->logo_url);
        $this->assertSame([
            '/storage/listings/gallery/a.webp',
            '/storage/listings/gallery/b.webp',
            '/storage/listings/gallery/c.webp',
        ], $free->gallery);
        $this->assertSame('Handmade goods', $free->tagline);
        $this->assertSame('shop@example.com', $free->email);
        $this->assertSame('Crafts', $free->details['specialty'] ?? null);
        $this->assertNotEmpty($free->details['products'] ?? []);

        $this->actingAsAdmin($admin)
            ->post(route('admin.listings.bulk'), [
                'ids' => [$listing->id],
                'action' => 'tier',
                'tier' => 'premium',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $premium = $listing->fresh();
        $this->assertSame('premium', $premium->tier);
        $this->assertSame('/storage/listings/logos/cedar.webp', $premium->logo_url);
        $this->assertCount(3, $premium->gallery ?? []);
        $this->assertSame('Handmade goods', $premium->tagline);
        $this->assertSame('Crafts', $premium->details['specialty'] ?? null);
    }

    public function test_admin_can_save_extra_locations_shown_on_public_listing(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Shopping',
            'slug' => 'shopping',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'title' => 'Twin Bakery',
            'slug' => 'twin-bakery-'.uniqid(),
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'premium',
            'priority' => 3,
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'latitude' => 0.0123,
            'longitude' => 37.0734,
        ]);

        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing->slug), [
                'title' => $listing->title,
                'slug' => $listing->slug,
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'city' => 'Nanyuki',
                'description' => '<p>'.implode(' ', array_fill(0, 40, 'bread')).'</p>',
                'status' => 'published',
                'tier' => 'premium',
                'claim_status' => 'unclaimed',
                'is_published' => true,
                'priority' => 3,
                'latitude' => 0.0123,
                'longitude' => 37.0734,
                'branches' => json_encode([
                    ['label' => 'Timau branch', 'location' => 'Timau', 'address' => 'Timau town', 'latitude' => 0.0871, 'longitude' => 37.2403],
                    ['label' => '', 'address' => '', 'latitude' => null, 'longitude' => null],
                    ['label' => 'Half pin', 'address' => 'Naromoru', 'latitude' => 0.1, 'longitude' => ''],
                ]),
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $branches = $listing->fresh()->branches;
        $this->assertCount(2, $branches);
        $this->assertSame('Timau branch', $branches[0]['label']);
        $this->assertSame('Timau', $branches[0]['location']);
        $this->assertEquals(0.0871, $branches[0]['latitude']);
        $this->assertSame('Naromoru', $branches[1]['address']);
        $this->assertNull($branches[1]['latitude']);

        $this->get(route('listings.show', $listing->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('listing.branches.0.label', 'Timau branch')
                ->where('listing.branches.1.address', 'Naromoru'));
    }

    public function test_extra_location_coordinates_must_be_valid(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Shopping',
            'slug' => 'shopping',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'title' => 'Twin Bakery',
            'slug' => 'twin-bakery-'.uniqid(),
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'premium',
            'claim_status' => 'unclaimed',
            'is_published' => true,
        ]);

        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing->slug), [
                'title' => $listing->title,
                'slug' => $listing->slug,
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'status' => 'published',
                'tier' => 'premium',
                'claim_status' => 'unclaimed',
                'branches' => json_encode([
                    ['label' => 'Bad', 'address' => 'Somewhere', 'latitude' => 120, 'longitude' => 37],
                ]),
            ])
            ->assertSessionHasErrors('branches.0.latitude');

        $this->assertNull($listing->fresh()->branches);
    }
}

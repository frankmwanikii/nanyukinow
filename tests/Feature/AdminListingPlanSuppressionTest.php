<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\PricingPlan;
use App\Models\User;
use App\Support\Membership;
use App\Support\PublishedListingsCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminListingPlanSuppressionTest extends TestCase
{
    use RefreshDatabase;

    public function test_expiring_admin_plan_keeps_listings_public_on_free(): void
    {
        PricingPlan::ensureDefaults();

        $admin = User::factory()->admin()->create([
            'plan' => Membership::STANDARD,
            'last_paid_plan' => Membership::STANDARD,
            'plan_expires_at' => now()->subDay(),
        ]);
        $category = Category::query()->create([
            'name' => 'Things to Do',
            'slug' => 'thingsToDo',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Olpejata Conservancy',
            'slug' => 'olpejata-conservancy',
            'status' => 'published',
            'tier' => Membership::STANDARD,
            'priority' => Membership::listingPriority(Membership::STANDARD),
            'is_published' => true,
            'is_featured' => true,
            'suppressed_by_plan_expiry' => false,
        ]);

        $this->artisan('membership:process-renewals')->assertSuccessful();

        $admin->refresh();
        $listing->refresh();

        $this->assertSame(Membership::FREE, $admin->plan);
        $this->assertTrue((bool) $listing->is_published);
        $this->assertFalse((bool) $listing->suppressed_by_plan_expiry);
        $this->assertSame(Membership::FREE, $listing->tier);
        $this->assertFalse((bool) $listing->is_featured);
        $this->assertTrue(Listing::query()->published()->whereKey($listing->id)->exists());
    }

    public function test_renewal_cron_does_not_re_wipe_admin_repromoted_listing_tiers(): void
    {
        PricingPlan::ensureDefaults();

        $admin = User::factory()->admin()->create([
            'plan' => Membership::PREMIUM,
            'last_paid_plan' => Membership::PREMIUM,
            'plan_expires_at' => now()->subDay(),
        ]);
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Tha Nickolee Hotel',
            'slug' => 'tha-nickolee-hotel',
            'status' => 'published',
            'tier' => Membership::PREMIUM,
            'priority' => Membership::listingPriority(Membership::PREMIUM),
            'is_published' => true,
            'is_featured' => true,
            'suppressed_by_plan_expiry' => false,
        ]);

        $this->artisan('membership:process-renewals')->assertSuccessful();

        $admin->refresh();
        $listing->refresh();

        $this->assertSame(Membership::FREE, $admin->plan);
        $this->assertSame(Membership::PREMIUM, $admin->last_paid_plan);
        $this->assertSame(Membership::FREE, $listing->tier);

        $listing->update([
            'tier' => Membership::PREMIUM,
            'priority' => Membership::listingPriority(Membership::PREMIUM),
            'is_featured' => true,
        ]);

        $this->artisan('membership:process-renewals')->assertSuccessful();

        $listing->refresh();

        $this->assertSame(Membership::PREMIUM, $listing->tier);
        $this->assertTrue((bool) $listing->is_featured);
        $this->assertSame(Membership::listingPriority(Membership::PREMIUM), $listing->priority);
    }

    public function test_admin_publish_clears_plan_expiry_suppression(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Things to Do',
            'slug' => 'thingsToDo',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Olpejata Conservancy',
            'slug' => 'olpejata-conservancy-publish',
            'location' => 'Nanyuki',
            'status' => 'published',
            'tier' => Membership::FREE,
            'claim_status' => 'unclaimed',
            'is_published' => false,
            'suppressed_by_plan_expiry' => true,
        ]);

        PublishedListingsCatalogue::forget();

        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing), [
                'title' => 'Olpejata Conservancy',
                'slug' => 'olpejata-conservancy-publish',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'status' => 'published',
                'tier' => 'free',
                'claim_status' => 'unclaimed',
                'is_published' => true,
                'is_featured' => false,
                'is_trending' => false,
                'priority' => 1,
            ])
            ->assertRedirect();

        $listing->refresh();

        $this->assertTrue((bool) $listing->is_published);
        $this->assertFalse((bool) $listing->suppressed_by_plan_expiry);
        $this->assertTrue(Listing::query()->published()->whereKey($listing->id)->exists());
    }

    public function test_admin_bulk_publish_clears_plan_expiry_suppression(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Hidden Lodge',
            'slug' => 'hidden-lodge-bulk',
            'status' => 'published',
            'tier' => Membership::FREE,
            'claim_status' => 'unclaimed',
            'is_published' => false,
            'suppressed_by_plan_expiry' => true,
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.listings.bulk'), [
                'ids' => [$listing->id],
                'action' => 'publish',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $listing->refresh();

        $this->assertTrue((bool) $listing->is_published);
        $this->assertFalse((bool) $listing->suppressed_by_plan_expiry);
        $this->assertTrue(Listing::query()->published()->whereKey($listing->id)->exists());
    }
}

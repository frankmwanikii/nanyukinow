<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminListingExpiryDisplayTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_edit_form_includes_expires_at_for_datetime_local(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $expiresAt = now()->addMonth()->seconds(0);
        $listing = Listing::query()->create([
            'title' => 'Expiry Lodge',
            'slug' => 'expiry-lodge',
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'featured',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'is_featured' => true,
            'priority' => 2,
            'published_at' => now()->subDay()->seconds(0),
            'expires_at' => $expiresAt,
        ]);

        $this->actingAsAdmin($admin)
            ->get(route('admin.listings.edit', $listing))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Listings/Form')
                ->where('listing.expires_at', $expiresAt->format('Y-m-d\TH:i'))
                ->where('listing.published_at', $listing->published_at->format('Y-m-d\TH:i')));
    }

    public function test_admin_update_persists_datetime_local_expires_at(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $listing = Listing::query()->create([
            'title' => 'Persist Lodge',
            'slug' => 'persist-lodge',
            'category_id' => $category->id,
            'status' => 'published',
            'tier' => 'featured',
            'claim_status' => 'unclaimed',
            'is_published' => true,
            'is_featured' => true,
            'priority' => 2,
            'published_at' => now(),
        ]);

        $expiresAt = now()->addDays(45)->seconds(0)->format('Y-m-d\TH:i');

        $this->actingAsAdmin($admin)
            ->put(route('admin.listings.update', $listing), [
                'title' => 'Persist Lodge',
                'slug' => 'persist-lodge',
                'category_id' => $category->id,
                'status' => 'published',
                'tier' => 'featured',
                'claim_status' => 'unclaimed',
                'is_published' => true,
                'is_featured' => true,
                'is_trending' => false,
                'is_verified' => false,
                'priority' => 2,
                'expires_at' => $expiresAt,
                'published_at' => now()->format('Y-m-d\TH:i'),
            ])
            ->assertRedirect();

        $listing->refresh();
        $this->assertNotNull($listing->expires_at);
        $this->assertSame($expiresAt, $listing->expires_at->format('Y-m-d\TH:i'));
    }

    public function test_admin_draft_autosave_persists_and_returns_expires_at(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create([
            'name' => 'Eat & Drink',
            'slug' => 'eatDrink',
            'sort_order' => 1,
        ]);

        $create = $this->actingAsAdmin($admin)->postJson(route('admin.listings.draft'), [
            'category_id' => $category->id,
            'title' => 'Draft with expiry',
            'location' => 'Nanyuki',
            'tier' => 'featured',
        ]);

        $create->assertOk();
        $slug = $create->json('listing.slug');
        $expiresAt = now()->addDays(20)->seconds(0)->format('Y-m-d\TH:i');

        $this->actingAsAdmin($admin)
            ->postJson(route('admin.listings.draft.update', $slug), [
                'category_id' => $category->id,
                'title' => 'Draft with expiry',
                'location' => 'Nanyuki',
                'tier' => 'featured',
                'priority' => 2,
                'expires_at' => $expiresAt,
            ])
            ->assertOk()
            ->assertJsonPath('listing.expires_at', $expiresAt);

        $listing = Listing::query()->where('slug', $slug)->first();
        $this->assertNotNull($listing);
        $this->assertNotNull($listing->expires_at);
        $this->assertSame($expiresAt, $listing->expires_at->format('Y-m-d\TH:i'));
    }
}

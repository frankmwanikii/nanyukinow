<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\ListingVerification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountListingsIndexTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_from_listings_index(): void
    {
        $this->get(route('account.listings.index'))
            ->assertRedirect(route('login'));
    }

    public function test_member_can_view_their_listings_index(): void
    {
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $user = User::factory()->create();
        $other = User::factory()->create();

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'title' => 'My Lodge',
            'slug' => 'my-lodge',
            'location' => 'Nanyuki',
            'tier' => 'free',
            'status' => 'published',
            'claim_status' => 'claimed',
            'is_published' => true,
        ]);

        Listing::query()->create([
            'user_id' => $other->id,
            'category_id' => $category->id,
            'title' => 'Other Lodge',
            'slug' => 'other-lodge',
            'location' => 'Nanyuki',
            'tier' => 'free',
            'status' => 'published',
            'claim_status' => 'claimed',
            'is_published' => true,
        ]);

        $this->actingAs($user)
            ->get(route('account.listings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Listings/Index')
                ->has('plan')
                ->has('listings', 1)
                ->where('listings.0.title', 'My Lodge'));
    }

    public function test_listings_index_marks_published_listings_as_requestable_for_verification(): void
    {
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $user = User::factory()->create();

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'title' => 'Open Lodge',
            'slug' => 'open-lodge',
            'location' => 'Nanyuki',
            'tier' => 'free',
            'status' => 'published',
            'claim_status' => 'claimed',
            'is_published' => true,
            'is_verified' => false,
        ]);

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'title' => 'Verified Lodge',
            'slug' => 'verified-lodge',
            'location' => 'Nanyuki',
            'tier' => 'free',
            'status' => 'published',
            'claim_status' => 'claimed',
            'is_published' => true,
            'is_verified' => true,
        ]);

        $pending = Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'title' => 'Pending Lodge',
            'slug' => 'pending-lodge',
            'location' => 'Nanyuki',
            'tier' => 'free',
            'status' => 'published',
            'claim_status' => 'claimed',
            'is_published' => true,
            'is_verified' => false,
        ]);

        ListingVerification::query()->create([
            'listing_id' => $pending->id,
            'user_id' => $user->id,
            'proof_type' => 'business_permit',
            'documents' => [['url' => '/storage/demo.pdf', 'name' => 'demo.pdf']],
            'status' => ListingVerification::STATUS_PENDING,
        ]);

        $this->actingAs($user)
            ->get(route('account.listings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Listings/Index')
                ->has('listings', 3)
                ->where('listings', fn ($listings) => collect($listings)->contains(
                    fn ($listing) => $listing['slug'] === 'open-lodge'
                        && $listing['can_request_verification'] === true
                        && $listing['verification_status'] === null,
                ))
                ->where('listings', fn ($listings) => collect($listings)->contains(
                    fn ($listing) => $listing['slug'] === 'verified-lodge'
                        && $listing['is_verified'] === true
                        && $listing['can_request_verification'] === false,
                ))
                ->where('listings', fn ($listings) => collect($listings)->contains(
                    fn ($listing) => $listing['slug'] === 'pending-lodge'
                        && $listing['verification_status'] === 'pending'
                        && $listing['can_request_verification'] === false,
                )));
    }

    public function test_listings_index_includes_rejection_reason_for_declined_verification(): void
    {
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $user = User::factory()->create();

        $listing = Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'title' => 'Declined Lodge',
            'slug' => 'declined-lodge',
            'location' => 'Nanyuki',
            'tier' => 'free',
            'status' => 'published',
            'claim_status' => 'claimed',
            'is_published' => true,
            'is_verified' => false,
        ]);

        ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $user->id,
            'proof_type' => 'business_permit',
            'documents' => [['url' => '/storage/demo.pdf', 'name' => 'demo.pdf']],
            'status' => ListingVerification::STATUS_REJECTED,
            'admin_notes' => '<p>License is <strong>expired</strong>.</p><script>alert(1)</script>',
            'reviewed_at' => now(),
        ]);

        $this->actingAs($user)
            ->get(route('account.listings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Listings/Index')
                ->where('listings.0.slug', 'declined-lodge')
                ->where('listings.0.verification_status', 'rejected')
                ->where('listings.0.can_request_verification', true)
                ->where(
                    'listings.0.verification_notes',
                    '<p>License is <strong>expired</strong>.</p>',
                ));
    }
}

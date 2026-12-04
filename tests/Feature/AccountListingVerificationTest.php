<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\ListingVerification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AccountListingVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function makePublishedListing(User $owner, array $overrides = []): Listing
    {
        $category = Category::query()->first()
            ?? Category::query()->create([
                'name' => 'Eat & Drink',
                'slug' => 'eat-drink',
                'is_active' => true,
                'sort_order' => 1,
            ]);

        return Listing::query()->create(array_merge([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Trout Tree',
            'slug' => 'trout-tree-verify',
            'location' => 'Nanyuki',
            'status' => 'published',
            'is_published' => true,
            'claim_status' => 'claimed',
            'is_verified' => false,
        ], $overrides));
    }

    public function test_owner_can_open_verification_request_form(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        $this->actingAs($owner)
            ->get(route('account.listings.verification.create', $listing->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Listings/RequestVerification')
                ->where('listing.slug', $listing->slug)
                ->has('proofTypes')
                ->etc());
    }

    public function test_owner_can_submit_verification_request_with_documents(): void
    {
        Storage::fake('public');
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        $response = $this->actingAs($owner)->post(
            route('account.listings.verification.store', $listing->slug),
            [
                'proof_type' => 'business_permit',
                'notes' => 'Trade license attached.',
                'confirmed' => '1',
                'documents' => [
                    UploadedFile::fake()->image('permit.jpg'),
                ],
            ],
        );

        $response->assertRedirect(route('account.listings.index'));
        $this->assertDatabaseHas('listing_verifications', [
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'business_permit',
            'status' => ListingVerification::STATUS_PENDING,
        ]);
        $this->assertFalse($listing->fresh()->is_verified);
    }

    public function test_verification_requires_documents_and_confirmation(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        $this->actingAs($owner)
            ->post(route('account.listings.verification.store', $listing->slug), [
                'proof_type' => 'business_permit',
            ])
            ->assertSessionHasErrors(['documents', 'confirmed']);

        $this->assertDatabaseCount('listing_verifications', 0);
    }

    public function test_non_owner_cannot_request_verification(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        $this->actingAs($intruder)
            ->get(route('account.listings.verification.create', $listing->slug))
            ->assertForbidden();
    }

    public function test_draft_listing_cannot_request_verification(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner, [
            'status' => 'draft',
            'is_published' => false,
            'slug' => 'draft-verify',
        ]);

        $this->actingAs($owner)
            ->from(route('account.listings.index'))
            ->get(route('account.listings.verification.create', $listing->slug))
            ->assertRedirect(route('account.listings.index'))
            ->assertSessionHas('error');
    }

    public function test_pending_request_blocks_a_second_submission(): void
    {
        Storage::fake('public');
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'utility_bill',
            'documents' => [['url' => '/storage/demo.pdf', 'name' => 'demo.pdf']],
            'status' => ListingVerification::STATUS_PENDING,
        ]);

        $this->actingAs($owner)
            ->from(route('account.listings.index'))
            ->post(route('account.listings.verification.store', $listing->slug), [
                'proof_type' => 'business_permit',
                'confirmed' => '1',
                'documents' => [
                    UploadedFile::fake()->image('second.jpg'),
                ],
            ])
            ->assertRedirect(route('account.listings.index'))
            ->assertSessionHas('error');

        $this->assertDatabaseCount('listing_verifications', 1);
    }

    public function test_owner_can_resubmit_after_rejection(): void
    {
        Storage::fake('public');
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'utility_bill',
            'documents' => [['url' => '/storage/old.pdf', 'name' => 'old.pdf']],
            'status' => ListingVerification::STATUS_REJECTED,
            'admin_notes' => 'Need a clearer permit.',
            'reviewed_at' => now(),
        ]);

        $this->actingAs($owner)
            ->get(route('account.listings.verification.create', $listing->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Listings/RequestVerification')
                ->etc());

        $this->actingAs($owner)
            ->post(route('account.listings.verification.store', $listing->slug), [
                'proof_type' => 'business_permit',
                'notes' => 'Fresh permit attached.',
                'confirmed' => '1',
                'documents' => [
                    UploadedFile::fake()->image('permit.jpg'),
                ],
            ])
            ->assertRedirect(route('account.listings.index'));

        $this->assertDatabaseCount('listing_verifications', 2);
        $this->assertDatabaseHas('listing_verifications', [
            'listing_id' => $listing->id,
            'proof_type' => 'business_permit',
            'status' => ListingVerification::STATUS_PENDING,
        ]);
    }

    public function test_account_dashboard_shows_rejected_verification_reason(): void
    {
        $owner = User::factory()->create();
        $listing = $this->makePublishedListing($owner);

        ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'business_permit',
            'documents' => [['url' => '/storage/demo.pdf', 'name' => 'demo.pdf']],
            'status' => ListingVerification::STATUS_REJECTED,
            'admin_notes' => '<p>Need a clearer permit.</p>',
            'reviewed_at' => now(),
        ]);

        $this->actingAs($owner)
            ->get(route('account.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Index')
                ->has('rejectedVerifications', 1)
                ->where('rejectedVerifications.0.slug', $listing->slug)
                ->where(
                    'rejectedVerifications.0.verification_notes',
                    '<p>Need a clearer permit.</p>',
                ));
    }
}

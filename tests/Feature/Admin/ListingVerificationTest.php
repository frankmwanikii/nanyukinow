<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Listing;
use App\Models\ListingVerification;
use App\Models\User;
use App\Notifications\ListingVerificationReviewedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ListingVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function makeListing(User $owner, array $overrides = []): Listing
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
            'slug' => 'trout-tree-admin-verify',
            'location' => 'Nanyuki',
            'status' => 'published',
            'is_published' => true,
            'claim_status' => 'claimed',
            'is_verified' => false,
        ], $overrides));
    }

    private function makePendingVerification(Listing $listing, User $owner): ListingVerification
    {
        return ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'business_permit',
            'notes' => 'Attached trade license.',
            'documents' => [
                [
                    'url' => '/storage/listings/verifications/permit.jpg',
                    'name' => 'permit.jpg',
                    'mime' => 'image/jpeg',
                ],
            ],
            'status' => ListingVerification::STATUS_PENDING,
        ]);
    }

    public function test_admin_verifications_index_lists_pending_requests(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->get(route('admin.verifications.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Verifications/Index')
                ->where('filters.status', 'pending')
                ->has('verifications.data', 1)
                ->where('counts.pending', 1)
                ->etc());
    }

    public function test_admin_can_approve_verification_and_notify_owner(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create(['email' => 'owner@example.test']);
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->post(route('admin.verifications.approve', $verification), [
                'admin_notes' => 'Documents match.',
                'notify_owner' => true,
            ])
            ->assertRedirect(route('admin.verifications.index', ['status' => 'pending']));

        $verification->refresh();
        $listing->refresh();

        $this->assertSame(ListingVerification::STATUS_APPROVED, $verification->status);
        $this->assertTrue($listing->is_verified);
        $this->assertSame($admin->id, $verification->reviewed_by);
        $this->assertNotNull($verification->reviewed_at);

        Notification::assertSentTo(
            $owner,
            ListingVerificationReviewedNotification::class,
            function (ListingVerificationReviewedNotification $notification) use ($listing): bool {
                return $notification->listing->is($listing)
                    && $notification->outcome === 'approved';
            },
        );
    }

    public function test_admin_can_reject_verification_and_notify_owner(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->post(route('admin.verifications.reject', $verification), [
                'admin_notes' => 'License is expired.',
                'notify_owner' => true,
            ])
            ->assertRedirect(route('admin.verifications.index', ['status' => 'pending']));

        $verification->refresh();
        $listing->refresh();

        $this->assertSame(ListingVerification::STATUS_REJECTED, $verification->status);
        $this->assertFalse($listing->is_verified);
        $this->assertSame('License is expired.', $verification->admin_notes);

        Notification::assertSentTo(
            $owner,
            ListingVerificationReviewedNotification::class,
            function (ListingVerificationReviewedNotification $notification): bool {
                return $notification->outcome === 'rejected';
            },
        );
    }

    public function test_reject_requires_admin_notes(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->post(route('admin.verifications.reject', $verification), [
                'admin_notes' => '',
            ])
            ->assertSessionHasErrors('admin_notes');

        $this->assertSame(
            ListingVerification::STATUS_PENDING,
            $verification->fresh()->status,
        );
    }

    public function test_reject_sanitizes_rich_text_admin_notes(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->post(route('admin.verifications.reject', $verification), [
                'admin_notes' => '<p>License is <strong>expired</strong>.</p><script>alert(1)</script>',
                'notify_owner' => true,
            ])
            ->assertRedirect(route('admin.verifications.index', ['status' => 'pending']));

        $this->assertSame(
            '<p>License is <strong>expired</strong>.</p>',
            $verification->fresh()->admin_notes,
        );
    }

    public function test_reject_rejects_empty_rich_text_admin_notes(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->post(route('admin.verifications.reject', $verification), [
                'admin_notes' => '<p><br></p>',
            ])
            ->assertSessionHasErrors('admin_notes');

        $this->assertSame(
            ListingVerification::STATUS_PENDING,
            $verification->fresh()->status,
        );
    }

    public function test_approving_one_request_closes_other_pending_requests(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $first = $this->makePendingVerification($listing, $owner);
        $second = ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'utility_bill',
            'documents' => [['url' => '/storage/bill.pdf', 'name' => 'bill.pdf']],
            'status' => ListingVerification::STATUS_PENDING,
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.verifications.approve', $first), [
                'notify_owner' => false,
            ])
            ->assertRedirect();

        $this->assertSame(ListingVerification::STATUS_APPROVED, $first->fresh()->status);
        $this->assertSame(ListingVerification::STATUS_REJECTED, $second->fresh()->status);
        $this->assertTrue($listing->fresh()->is_verified);
        Notification::assertNothingSent();
    }

    public function test_pending_verifications_count_is_shared_with_admin(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->get(route('admin.dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('pendingVerifications', 1)
                ->etc());
    }

    public function test_member_cannot_access_admin_verifications(): void
    {
        $member = User::factory()->create();

        $this->actingAs($member)
            ->get(route('admin.verifications.index'))
            ->assertRedirect(route('admin.login'));
    }

    public function test_admin_can_download_verification_document(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);

        $relative = 'listings/verifications/permit.jpg';
        Storage::disk('public')->put($relative, 'fake-image-bytes');

        $verification = ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'business_permit',
            'notes' => 'Attached trade license.',
            'documents' => [
                [
                    'url' => '/storage/'.$relative,
                    'name' => 'permit.jpg',
                    'mime' => 'image/jpeg',
                    'size' => 16,
                ],
            ],
            'status' => ListingVerification::STATUS_PENDING,
        ]);

        $this->actingAsAdmin($admin)
            ->get(route('admin.verifications.show', $verification))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Verifications/Show')
                ->where('verification.documents.0.name', 'permit.jpg')
                ->where(
                    'verification.documents.0.download_url',
                    route('admin.verifications.documents.download', [
                        'verification' => $verification,
                        'index' => 0,
                    ]),
                )
                ->etc());

        $download = $this->actingAsAdmin($admin)
            ->get(route('admin.verifications.documents.download', [
                'verification' => $verification,
                'index' => 0,
            ]))
            ->assertOk();

        $this->assertStringContainsString(
            'attachment',
            (string) $download->headers->get('content-disposition'),
        );
        $this->assertStringContainsString(
            'permit.jpg',
            (string) $download->headers->get('content-disposition'),
        );

        $inline = $this->actingAsAdmin($admin)
            ->get(route('admin.verifications.documents.download', [
                'verification' => $verification,
                'index' => 0,
                'inline' => 1,
            ]))
            ->assertOk();

        $this->assertStringContainsString(
            'inline',
            (string) $inline->headers->get('content-disposition'),
        );
    }

    public function test_admin_download_rejects_missing_document_index(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAsAdmin($admin)
            ->get(route('admin.verifications.documents.download', [
                'verification' => $verification,
                'index' => 9,
            ]))
            ->assertNotFound();
    }

    public function test_member_cannot_download_verification_document(): void
    {
        $member = User::factory()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner);
        $verification = $this->makePendingVerification($listing, $owner);

        $this->actingAs($member)
            ->get(route('admin.verifications.documents.download', [
                'verification' => $verification,
                'index' => 0,
            ]))
            ->assertRedirect(route('admin.login'));
    }

    public function test_admin_can_delete_verification_and_clear_verified_mark(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create();
        $listing = $this->makeListing($owner, [
            'is_verified' => true,
            'slug' => 'verified-to-delete',
        ]);

        $verification = ListingVerification::query()->create([
            'listing_id' => $listing->id,
            'user_id' => $owner->id,
            'proof_type' => 'business_permit',
            'documents' => [['url' => '/storage/demo.pdf', 'name' => 'demo.pdf']],
            'status' => ListingVerification::STATUS_APPROVED,
            'reviewed_at' => now(),
            'reviewed_by' => $admin->id,
        ]);

        $this->actingAsAdmin($admin)
            ->delete(route('admin.verifications.destroy', $verification), [
                'status' => 'approved',
            ])
            ->assertRedirect(route('admin.verifications.index', ['status' => 'approved']));

        $this->assertDatabaseMissing('listing_verifications', [
            'id' => $verification->id,
        ]);
        $this->assertFalse($listing->fresh()->is_verified);
    }
}

<?php

namespace Tests\Feature\Admin;

use App\Mail\ListingReviewedMail;
use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use App\Notifications\ListingReviewedNotification;
use App\Support\ListingEditLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ListingApproveTest extends TestCase
{
    use RefreshDatabase;

    private function seedStayCategory(): Category
    {
        return Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 2,
        ]);
    }

    public function test_admin_can_approve_pending_listing_and_notify_owner(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create(['email' => 'owner@example.test']);
        $category = $this->seedStayCategory();

        $listing = Listing::query()->create([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'The Loft',
            'slug' => 'the-loft',
            'location' => 'Nanyuki',
            'status' => 'pending',
            'tier' => 'premium',
            'is_published' => false,
            'claim_status' => 'claimed',
            'review_notes' => 'Needs a clearer cover photo.',
            'review_notes_at' => now(),
            'review_notes_by' => $admin->id,
        ]);

        $this->actingAsAdmin($admin)
            ->from(route('admin.listings.index'))
            ->post(route('admin.listings.approve', $listing->slug))
            ->assertRedirect(route('admin.listings.index'))
            ->assertSessionHas('success');

        $listing->refresh();
        $this->assertSame('published', $listing->status);
        $this->assertTrue((bool) $listing->is_published);
        $this->assertNotNull($listing->published_at);
        $this->assertNull($listing->review_notes);
        $this->assertNull($listing->review_notes_at);
        $this->assertNull($listing->review_notes_by);

        Notification::assertSentTo(
            $owner,
            ListingReviewedNotification::class,
            function (ListingReviewedNotification $notification, array $channels) use ($owner, $listing): bool {
                $this->assertContains('mail', $channels);
                $this->assertContains('database', $channels);

                $mail = $notification->toMail($owner);

                return $notification->listing->is($listing)
                    && $notification->outcome === 'published'
                    && $mail instanceof ListingReviewedMail
                    && $mail->envelope()->subject === '“The Loft” is now live on Nanyuki Now';
            },
        );
    }

    public function test_approve_rejects_non_pending_listings(): void
    {
        $admin = User::factory()->admin()->create();
        $category = $this->seedStayCategory();

        $listing = Listing::query()->create([
            'user_id' => User::factory()->create()->id,
            'category_id' => $category->id,
            'title' => 'Already Live',
            'slug' => 'already-live',
            'location' => 'Nanyuki',
            'status' => 'published',
            'tier' => 'free',
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->actingAsAdmin($admin)
            ->from(route('admin.listings.index'))
            ->post(route('admin.listings.approve', $listing->slug))
            ->assertRedirect(route('admin.listings.index'))
            ->assertSessionHas('error');

        $this->assertSame('published', $listing->fresh()->status);
    }

    public function test_approve_skips_listing_locked_by_another_admin(): void
    {
        $admin = User::factory()->admin()->create();
        $otherAdmin = User::factory()->admin()->create();
        $category = $this->seedStayCategory();

        $listing = Listing::query()->create([
            'user_id' => User::factory()->create()->id,
            'category_id' => $category->id,
            'title' => 'Locked Lodge',
            'slug' => 'locked-lodge',
            'location' => 'Nanyuki',
            'status' => 'pending',
            'tier' => 'free',
            'is_published' => false,
        ]);

        ListingEditLock::acquire($listing, $otherAdmin);

        $this->actingAsAdmin($admin)
            ->from(route('admin.listings.index'))
            ->post(route('admin.listings.approve', $listing->slug))
            ->assertRedirect(route('admin.listings.index'))
            ->assertSessionHas('error');

        $listing->refresh();
        $this->assertSame('pending', $listing->status);
        $this->assertFalse((bool) $listing->is_published);
    }
}

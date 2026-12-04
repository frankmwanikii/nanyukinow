<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use App\Notifications\ListingChangesRequestedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ListingRequestChangesTest extends TestCase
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

    public function test_admin_can_request_changes_and_notify_owner(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $owner = User::factory()->create(['email' => 'owner@example.test']);
        $category = $this->seedStayCategory();

        $listing = Listing::query()->create([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Razack Homestays',
            'slug' => 'razack-homestays',
            'location' => 'Nanyuki',
            'status' => 'pending',
            'tier' => 'premium',
            'is_published' => false,
            'claim_status' => 'claimed',
        ]);

        $response = $this->actingAsAdmin($admin)->post(
            route('admin.listings.request-changes', $listing->slug),
            [
                'review_notes' => 'Add clearer bedroom photos.',
                'notify_owner' => true,
            ],
        );

        $response->assertRedirect(route('admin.listings.edit', $listing->slug));

        $listing->refresh();
        $this->assertSame('draft', $listing->status);
        $this->assertFalse((bool) $listing->is_published);
        $this->assertSame('Add clearer bedroom photos.', $listing->review_notes);
        $this->assertNotNull($listing->review_notes_at);
        $this->assertSame($admin->id, $listing->review_notes_by);

        Notification::assertSentTo(
            $owner,
            ListingChangesRequestedNotification::class,
            function (ListingChangesRequestedNotification $notification) use ($listing): bool {
                return $notification->listing->is($listing)
                    && $notification->listing->review_notes === 'Add clearer bedroom photos.';
            },
        );
    }

    public function test_request_changes_requires_notes_and_owner(): void
    {
        $admin = User::factory()->admin()->create();
        $category = $this->seedStayCategory();

        $listing = Listing::query()->create([
            'user_id' => null,
            'category_id' => $category->id,
            'title' => 'Orphan Lodge',
            'slug' => 'orphan-lodge',
            'location' => 'Nanyuki',
            'status' => 'pending',
            'tier' => 'free',
            'is_published' => false,
        ]);

        $this->actingAsAdmin($admin)->post(
            route('admin.listings.request-changes', $listing->slug),
            ['review_notes' => ''],
        )->assertSessionHasErrors('review_notes');

        $this->actingAsAdmin($admin)->from(route('admin.listings.edit', $listing->slug))
            ->post(route('admin.listings.request-changes', $listing->slug), [
                'review_notes' => 'Please add a phone number.',
            ])
            ->assertRedirect(route('admin.listings.edit', $listing->slug))
            ->assertSessionHas('error');

        $listing->refresh();
        $this->assertSame('pending', $listing->status);
        $this->assertNull($listing->review_notes);
    }

    public function test_owner_resubmit_clears_review_notes(): void
    {
        $owner = User::factory()->create(['plan' => 'premium']);
        $category = $this->seedStayCategory();

        $listing = Listing::query()->create([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Cedar Cottage',
            'slug' => 'cedar-cottage',
            'location' => 'Nanyuki',
            'status' => 'draft',
            'tier' => 'premium',
            'is_published' => false,
            'claim_status' => 'claimed',
            'review_notes' => 'Fix the map pin.',
            'review_notes_at' => now(),
            'review_notes_by' => User::factory()->admin()->create()->id,
            'subcategory' => ['Homestay'],
            'description' => '<p>Quiet cottage</p>',
        ]);

        $this->actingAs($owner)->put(route('account.listings.update', $listing->slug), [
            'category_id' => $category->id,
            'title' => 'Cedar Cottage',
            'location' => 'Nanyuki',
            'tier' => 'premium',
            'subcategory' => ['Homestay'],
            'description' => '<p>Quiet cottage with clearer pin</p>',
            'amenities' => [],
            'hours' => [],
            'details' => [],
            'social_links' => [],
            'gallery_urls' => [],
        ])->assertRedirect(route('account.listings.index'));

        $listing->refresh();
        $this->assertSame('pending', $listing->status);
        $this->assertNull($listing->review_notes);
        $this->assertNull($listing->review_notes_at);
        $this->assertNull($listing->review_notes_by);
    }
}

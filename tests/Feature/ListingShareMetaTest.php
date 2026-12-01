<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListingShareMetaTest extends TestCase
{
    use RefreshDatabase;

    private function makeListing(array $overrides = []): Listing
    {
        $category = Category::query()->firstOrCreate(
            ['slug' => 'eatDrink'],
            ['name' => 'Eat & Drink', 'sort_order' => 1],
        );

        return Listing::query()->create(array_merge([
            'user_id' => User::factory()->create()->id,
            'category_id' => $category->id,
            'title' => 'Share Cafe',
            'slug' => 'share-cafe-'.uniqid(),
            'location' => 'Nanyuki',
            'status' => 'published',
            'tier' => 'free',
            'is_published' => true,
            'published_at' => now(),
            'image_url' => '/storage/listings/covers/share-cafe.jpg',
            'description' => '<p>Warm meals and mountain views in town.</p>',
        ], $overrides));
    }

    public function test_listing_show_exposes_cover_image_and_about_for_sharing(): void
    {
        $listing = $this->makeListing();

        $this->get(route('listings.show', $listing->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Listings/Show')
                ->where('listing.image', '/storage/listings/covers/share-cafe.jpg')
                ->where('listing.about', '<p>Warm meals and mountain views in town.</p>')
            );
    }

    public function test_listing_show_html_includes_absolute_cover_open_graph_tags(): void
    {
        config(['app.url' => 'https://nanyukinow.co.ke']);

        $listing = $this->makeListing([
            'slug' => 'share-cafe-og',
        ]);

        $image = 'https://nanyukinow.co.ke/storage/listings/covers/share-cafe.jpg';

        $this->get(route('listings.show', $listing->slug))
            ->assertOk()
            ->assertSee('property="og:image"', false)
            ->assertSee('content="'.$image.'"', false)
            ->assertSee('property="og:site_name"', false)
            ->assertSee('content="Nanyuki Now"', false)
            ->assertSee('content="Share Cafe on Nanyuki Now"', false)
            ->assertSee('content="Warm meals and mountain views in town."', false);
    }

    public function test_listing_show_falls_back_to_event_poster_as_image(): void
    {
        $listing = $this->makeListing([
            'image_url' => null,
            'event_poster_url' => '/storage/listings/posters/share-event.jpg',
        ]);

        $this->get(route('listings.show', $listing->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Listings/Show')
                ->where('listing.image', '/storage/listings/posters/share-event.jpg')
                ->where('listing.eventPoster', '/storage/listings/posters/share-event.jpg')
            );
    }
}

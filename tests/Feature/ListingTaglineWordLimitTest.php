<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use App\Support\ListingTagline;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ListingTaglineWordLimitTest extends TestCase
{
    use RefreshDatabase;

    private function seedCategories(): void
    {
        Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);
    }

    private function twentyOneWordTagline(): string
    {
        return implode(' ', array_fill(0, ListingTagline::MAX_WORDS + 1, 'word'));
    }

    private function twentyWordTagline(): string
    {
        return implode(' ', array_fill(0, ListingTagline::MAX_WORDS, 'word'));
    }

    public function test_store_rejects_tagline_over_twenty_words(): void
    {
        Storage::fake('public');
        $this->seedCategories();

        $user = User::factory()->create();
        $category = Category::query()->where('slug', 'stay')->firstOrFail();

        $this->actingAs($user)
            ->post(route('account.listings.store'), [
                'title' => 'Cedar Cottage',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'tagline' => $this->twentyOneWordTagline(),
                'description' => '<p>Quiet stay</p>',
                'tier' => 'free',
                'cover' => UploadedFile::fake()->image('cover.jpg', 800, 600),
                'gallery_urls' => json_encode([]),
                'social_links' => json_encode([]),
                'amenities' => json_encode([]),
                'details' => json_encode([]),
            ])
            ->assertSessionHasErrors(['tagline']);
    }

    public function test_store_accepts_tagline_at_twenty_words(): void
    {
        Storage::fake('public');
        $this->seedCategories();

        $user = User::factory()->create();
        $category = Category::query()->where('slug', 'stay')->firstOrFail();
        $tagline = $this->twentyWordTagline();

        $this->actingAs($user)
            ->post(route('account.listings.store'), [
                'title' => 'Cedar Cottage',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'tagline' => $tagline,
                'description' => '<p>Quiet stay</p>',
                'tier' => 'free',
                'cover' => UploadedFile::fake()->image('cover.jpg', 800, 600),
                'gallery_urls' => json_encode([]),
                'social_links' => json_encode([]),
                'amenities' => json_encode([]),
                'details' => json_encode([]),
            ])
            ->assertRedirect(route('account.listings.index'));

        $this->assertDatabaseHas('listings', [
            'title' => 'Cedar Cottage',
            'tagline' => $tagline,
        ]);
    }
}

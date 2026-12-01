<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ListingDraftGalleryAutosaveTest extends TestCase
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

    private function pngBytes(): string
    {
        $png = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
            true,
        );
        $this->assertNotFalse($png);

        return $png;
    }

    public function test_draft_autosave_does_not_duplicate_gallery_when_same_file_is_resent(): void
    {
        Storage::fake('public');
        $category = $this->seedStayCategory();
        $user = User::factory()->create(['plan' => 'premium']);
        $png = $this->pngBytes();

        $create = $this->actingAs($user)->post(
            route('account.listings.draft'),
            [
                'category_id' => $category->id,
                'title' => 'Lodge draft',
                'location' => 'Nanyuki',
                'tier' => 'premium',
                'gallery_urls' => json_encode([]),
                'gallery_file_meta' => json_encode([
                    ['kind' => 'bedroom', 'label' => 'Bedroom'],
                ]),
                'gallery_files' => [
                    UploadedFile::fake()->createWithContent('bed.png', $png),
                ],
            ],
        );

        $create->assertOk();
        $slug = $create->json('listing.slug');
        $gallery = $create->json('listing.gallery');
        $this->assertIsArray($gallery);
        $this->assertCount(1, $gallery);
        $src = $gallery[0]['src'] ?? $gallery[0] ?? null;
        $this->assertIsString($src);

        $repeat = $this->actingAs($user)->post(
            route('account.listings.draft.update', $slug),
            [
                'category_id' => $category->id,
                'title' => 'Lodge draft',
                'location' => 'Nanyuki',
                'tier' => 'premium',
                'gallery_urls' => json_encode([
                    ['src' => $src, 'kind' => 'bedroom', 'label' => 'Bedroom'],
                ]),
                'gallery_file_meta' => json_encode([
                    ['kind' => 'bedroom', 'label' => 'Bedroom'],
                ]),
                'gallery_files' => [
                    UploadedFile::fake()->createWithContent('bed-again.png', $png),
                ],
            ],
        );

        $repeat->assertOk();
        $this->assertCount(1, $repeat->json('listing.gallery'));

        $listing = Listing::query()->where('slug', $slug)->firstOrFail();
        $this->assertCount(1, $listing->gallery ?? []);
        $this->assertSame($src, $listing->gallery[0]['src'] ?? null);
    }
}

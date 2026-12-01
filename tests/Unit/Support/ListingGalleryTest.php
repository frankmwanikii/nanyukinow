<?php

namespace Tests\Unit\Support;

use App\Support\ListingGallery;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ListingGalleryTest extends TestCase
{
    private function pngBytes(): string
    {
        $png = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
            true,
        );
        $this->assertNotFalse($png);

        return $png;
    }

    public function test_from_request_does_not_reappend_identical_file_already_in_urls(): void
    {
        Storage::fake('public');
        $png = $this->pngBytes();
        $file = UploadedFile::fake()->createWithContent('bed.png', $png);

        $first = ListingGallery::fromRequest(
            [],
            [$file],
            [['kind' => 'bedroom', 'label' => 'Bedroom']],
        );

        $this->assertCount(1, $first);
        $src = $first[0]['src'] ?? null;
        $this->assertIsString($src);

        $again = ListingGallery::fromRequest(
            [['src' => $src, 'kind' => 'bedroom', 'label' => 'Bedroom']],
            [UploadedFile::fake()->createWithContent('bed-again.png', $png)],
            [['kind' => 'bedroom', 'label' => 'Bedroom']],
        );

        $this->assertCount(1, $again);
        $this->assertSame($src, $again[0]['src'] ?? null);
        $this->assertSame('bedroom', $again[0]['kind'] ?? null);
    }

    public function test_from_request_keeps_same_bytes_across_different_room_kinds(): void
    {
        Storage::fake('public');
        $png = $this->pngBytes();

        $gallery = ListingGallery::fromRequest(
            [],
            [
                UploadedFile::fake()->createWithContent('a.png', $png),
                UploadedFile::fake()->createWithContent('b.png', $png),
            ],
            [
                ['kind' => 'bedroom', 'label' => 'Bedroom'],
                ['kind' => 'kitchen', 'label' => 'Kitchen'],
            ],
        );

        $this->assertCount(2, $gallery);
        $this->assertSame($gallery[0]['src'] ?? null, $gallery[1]['src'] ?? null);
        $this->assertSame('bedroom', $gallery[0]['kind'] ?? null);
        $this->assertSame('kitchen', $gallery[1]['kind'] ?? null);
    }

    public function test_from_request_does_not_reappend_uncategorized_duplicate_url(): void
    {
        Storage::fake('public');
        $png = $this->pngBytes();

        $first = ListingGallery::fromRequest(
            [],
            [UploadedFile::fake()->createWithContent('one.png', $png)],
        );
        $this->assertCount(1, $first);
        $this->assertIsString($first[0]);

        $again = ListingGallery::fromRequest(
            [$first[0]],
            [UploadedFile::fake()->createWithContent('two.png', $png)],
        );

        $this->assertSame([$first[0]], $again);
    }
}

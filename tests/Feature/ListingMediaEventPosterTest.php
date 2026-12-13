<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Support\ListingMedia;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class ListingMediaEventPosterTest extends TestCase
{
    #[Test]
    public function sync_keeps_distinct_cover_and_poster(): void
    {
        [$image, $poster] = ListingMedia::syncEventCoverAndPoster(
            '/storage/listings/covers/a.jpg',
            '/storage/listings/posters/b.jpg',
        );

        $this->assertSame('/storage/listings/covers/a.jpg', $image);
        $this->assertSame('/storage/listings/posters/b.jpg', $poster);
    }

    #[Test]
    public function sync_copies_cover_to_poster_when_poster_missing(): void
    {
        [$image, $poster] = ListingMedia::syncEventCoverAndPoster(
            '/storage/listings/covers/a.jpg',
            null,
        );

        $this->assertSame('/storage/listings/covers/a.jpg', $image);
        $this->assertSame('/storage/listings/covers/a.jpg', $poster);
    }

    #[Test]
    public function sync_uses_new_poster_when_cover_was_cleared(): void
    {
        $existing = new Listing([
            'image_url' => '/storage/listings/covers/a.jpg',
            'event_poster_url' => '/storage/listings/posters/old.jpg',
        ]);

        [$image, $poster] = ListingMedia::syncEventCoverAndPoster(
            '/storage/listings/covers/a.jpg',
            '/storage/listings/posters/new.jpg',
            $existing,
            coverCleared: true,
        );

        $this->assertSame('/storage/listings/posters/new.jpg', $image);
        $this->assertSame('/storage/listings/posters/new.jpg', $poster);
    }

    #[Test]
    public function sync_returns_nulls_when_both_missing(): void
    {
        [$image, $poster] = ListingMedia::syncEventCoverAndPoster(null, null);

        $this->assertNull($image);
        $this->assertNull($poster);
    }
}

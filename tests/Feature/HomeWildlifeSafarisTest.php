<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class HomeWildlifeSafarisTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_wildlife_safaris_includes_only_wildlife_and_nature_listings(): void
    {
        $thingsToDo = Category::query()->create([
            'name' => 'Things to do',
            'slug' => 'thingsToDo',
            'sort_order' => 3,
        ]);

        Listing::query()->create([
            'category_id' => $thingsToDo->id,
            'title' => 'Ol Pejeta Conservancy',
            'slug' => 'ol-pejeta-conservancy',
            'status' => 'published',
            'is_published' => true,
            'published_at' => now(),
            'tier' => 'free',
            'priority' => 1,
            'subcategory' => ['Wildlife & Nature'],
        ]);

        Listing::query()->create([
            'category_id' => $thingsToDo->id,
            'title' => 'Pikipiki',
            'slug' => 'pikipiki',
            'status' => 'published',
            'is_published' => true,
            'published_at' => now(),
            'tier' => 'free',
            'priority' => 1,
            'subcategory' => ['Outdoor & Adventure'],
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Home')
                ->loadDeferredProps(fn (AssertableInertia $reload) => $reload
                    ->has('wildlifeSafaris', 1)
                    ->where('wildlifeSafaris.0.slug', 'ol-pejeta-conservancy')));
    }
}

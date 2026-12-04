<?php

namespace Tests\Unit\Support;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use App\Support\CuisineSuggestions;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class CuisineSuggestionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_tags_from_details_accepts_arrays_and_delimited_strings(): void
    {
        $this->assertSame(
            ['Kenyan', 'BBQ'],
            CuisineSuggestions::tagsFromDetails(['cuisine' => ['Kenyan', 'BBQ', '']]),
        );

        $this->assertSame(
            ['Swahili', 'Portuguese'],
            CuisineSuggestions::tagsFromDetails(['cuisine' => 'Swahili, Portuguese | Swahili']),
        );

        $this->assertSame([], CuisineSuggestions::tagsFromDetails(['cuisine' => null]));
        $this->assertSame([], CuisineSuggestions::tagsFromDetails([]));
    }

    public function test_discovered_returns_unique_eat_drink_cuisines_ordered_by_usage(): void
    {
        $user = User::factory()->create();
        $eatDrink = Category::query()->create([
            'name' => 'Eat & Drink',
            'slug' => 'eatDrink',
            'sort_order' => 1,
        ]);
        $stay = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 2,
        ]);

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $eatDrink->id,
            'title' => 'Cafe One',
            'slug' => 'cafe-one',
            'status' => 'published',
            'is_published' => true,
            'tier' => 'free',
            'priority' => 0,
            'details' => ['cuisine' => ['Swahili', 'Kenyan']],
        ]);

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $eatDrink->id,
            'title' => 'Cafe Two',
            'slug' => 'cafe-two',
            'status' => 'pending',
            'is_published' => false,
            'tier' => 'free',
            'priority' => 0,
            'details' => ['cuisine' => ['Swahili', 'Portuguese']],
        ]);

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $stay->id,
            'title' => 'Lodge',
            'slug' => 'lodge',
            'status' => 'published',
            'is_published' => true,
            'tier' => 'free',
            'priority' => 0,
            'details' => ['cuisine' => ['ShouldIgnore']],
        ]);

        $discovered = CuisineSuggestions::discovered();

        $this->assertSame(['Swahili', 'Kenyan', 'Portuguese'], $discovered);
        $this->assertNotContains('ShouldIgnore', $discovered);
    }

    public function test_forget_cache_clears_discovered_suggestions(): void
    {
        $user = User::factory()->create();
        $eatDrink = Category::query()->create([
            'name' => 'Eat & Drink',
            'slug' => 'eatDrink',
            'sort_order' => 1,
        ]);

        Listing::query()->create([
            'user_id' => $user->id,
            'category_id' => $eatDrink->id,
            'title' => 'Cafe',
            'slug' => 'cafe',
            'status' => 'published',
            'is_published' => true,
            'tier' => 'free',
            'priority' => 0,
            'details' => ['cuisine' => ['Swahili']],
        ]);

        $this->assertSame(['Swahili'], CuisineSuggestions::discovered());
        $this->assertTrue(Cache::has('cuisine_suggestions.discovered'));

        CuisineSuggestions::forgetCache();

        $this->assertFalse(Cache::has('cuisine_suggestions.discovered'));
    }
}

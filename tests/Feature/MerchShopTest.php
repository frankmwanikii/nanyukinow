<?php

namespace Tests\Feature;

use App\Models\MerchCategory;
use App\Models\MerchProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MerchShopTest extends TestCase
{
    use RefreshDatabase;

    public function test_merch_index_lists_published_products_only(): void
    {
        $category = MerchCategory::query()->create([
            'name' => 'Apparel',
            'slug' => 'apparel',
            'sort_order' => 1,
        ]);

        MerchProduct::factory()->published()->withCategory($category)->create([
            'name' => 'Soft Tee',
            'slug' => 'soft-tee',
            'price' => 2200,
        ]);
        MerchProduct::factory()->withCategory($category)->create([
            'name' => 'Draft Cap',
            'slug' => 'draft-cap',
            'is_published' => false,
            'published_at' => null,
        ]);

        $this->get(route('merch.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Merch/Index')
                ->has('products.data', 1)
                ->where('products.data.0.slug', 'soft-tee')
                ->where('categories.0.slug', 'apparel'));
    }

    public function test_merch_index_filters_by_category_and_sorts_by_price(): void
    {
        $apparel = MerchCategory::query()->create([
            'name' => 'Apparel',
            'slug' => 'apparel',
            'sort_order' => 1,
        ]);
        $bags = MerchCategory::query()->create([
            'name' => 'Bags',
            'slug' => 'bags',
            'sort_order' => 2,
        ]);

        MerchProduct::factory()->published()->withCategory($apparel)->create([
            'name' => 'Tee',
            'slug' => 'tee',
            'price' => 3000,
        ]);
        MerchProduct::factory()->published()->withCategory($apparel)->create([
            'name' => 'Hoodie',
            'slug' => 'hoodie',
            'price' => 1500,
        ]);
        MerchProduct::factory()->published()->withCategory($bags)->create([
            'name' => 'Tote',
            'slug' => 'tote',
            'price' => 900,
        ]);

        $this->get(route('merch.index', [
            'category' => 'apparel',
            'sort' => 'price_asc',
        ]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Merch/Index')
                ->has('products.data', 2)
                ->where('products.data.0.slug', 'hoodie')
                ->where('products.data.1.slug', 'tee')
                ->where('filters.category', 'apparel')
                ->where('filters.sort', 'price_asc'));
    }

    public function test_merch_show_renders_published_product(): void
    {
        $category = MerchCategory::query()->create([
            'name' => 'Caps',
            'slug' => 'caps',
            'sort_order' => 1,
        ]);

        $product = MerchProduct::factory()->published()->withCategory($category)->create([
            'name' => 'Mount Cap',
            'slug' => 'mount-cap',
            'price' => 1800,
            'colors' => ['Olive'],
            'sizes' => ['One size'],
        ]);

        MerchProduct::factory()->published()->withCategory($category)->create([
            'name' => 'Beanie',
            'slug' => 'beanie',
        ]);

        $this->get(route('merch.show', $product->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Merch/Show')
                ->where('product.slug', 'mount-cap')
                ->where('product.category', 'Caps')
                ->where('product.price', 1800)
                ->has('related'));
    }

    public function test_merch_show_hides_draft_products(): void
    {
        $product = MerchProduct::factory()->create([
            'name' => 'Hidden',
            'slug' => 'hidden',
            'is_published' => false,
            'published_at' => null,
        ]);

        $this->get(route('merch.show', $product->slug))->assertNotFound();
    }
}

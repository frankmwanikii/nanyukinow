<?php

namespace Tests\Feature\Admin;

use App\Models\MerchCategory;
use App\Models\MerchProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MerchProductManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_published_merch_product(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MerchCategory::query()->create([
            'name' => 'Apparel',
            'slug' => 'apparel',
            'sort_order' => 1,
        ]);

        $this->actingAsAdmin($admin)
            ->post(route('admin.merch.store'), [
                'name' => 'Nanyuki Soft Tee',
                'slug' => 'nanyuki-soft-tee',
                'merch_category_id' => $category->id,
                'description' => 'Cotton tee for highland mornings.',
                'price' => 2200,
                'compare_at_price' => 2800,
                'image_url' => '/storage/merch/tee.webp',
                'gallery' => ['/storage/merch/tee.webp'],
                'colors' => ['Olive', 'Sand'],
                'sizes' => ['S', 'M', 'L'],
                'stock_status' => MerchProduct::STOCK_IN_STOCK,
                'is_published' => true,
                'is_featured' => true,
                'sort_order' => 1,
            ])
            ->assertRedirect();

        $product = MerchProduct::query()->where('slug', 'nanyuki-soft-tee')->first();

        $this->assertNotNull($product);
        $this->assertSame($category->id, $product->merch_category_id);
        $this->assertSame(2200, $product->price);
        $this->assertTrue($product->is_published);
        $this->assertTrue($product->is_featured);
        $this->assertSame(['Olive', 'Sand'], $product->colors);
        $this->assertSame(['S', 'M', 'L'], $product->sizes);
    }

    public function test_admin_can_update_merch_product(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MerchCategory::query()->create([
            'name' => 'Bags',
            'slug' => 'bags',
            'sort_order' => 1,
        ]);
        $product = MerchProduct::factory()->withCategory($category)->create([
            'name' => 'Old Tote',
            'slug' => 'old-tote',
            'price' => 1000,
            'is_published' => false,
        ]);

        $this->actingAsAdmin($admin)
            ->put(route('admin.merch.update', $product), [
                'name' => 'Market Day Tote',
                'slug' => 'market-day-tote',
                'merch_category_id' => $category->id,
                'description' => 'Heavy canvas.',
                'price' => 1600,
                'colors' => ['Sand'],
                'sizes' => ['One size'],
                'stock_status' => MerchProduct::STOCK_IN_STOCK,
                'is_published' => true,
                'is_featured' => false,
                'sort_order' => 2,
            ])
            ->assertRedirect(route('admin.merch.edit', $product));

        $product->refresh();

        $this->assertSame('Market Day Tote', $product->name);
        $this->assertSame('market-day-tote', $product->slug);
        $this->assertSame(1600, $product->price);
        $this->assertTrue($product->is_published);
        $this->assertNotNull($product->published_at);
    }

    public function test_guest_cannot_manage_merch(): void
    {
        $this->get(route('admin.merch.index'))->assertRedirect();
        $this->post(route('admin.merch.store'), [])->assertRedirect();
    }

    public function test_admin_can_upload_merch_image(): void
    {
        Storage::fake('public');
        $admin = User::factory()->admin()->create();
        $file = UploadedFile::fake()->image('cap.jpg', 800, 1000);

        $response = $this->actingAsAdmin($admin)
            ->post(route('admin.merch.upload'), [
                'image' => $file,
            ]);

        $response->assertCreated();
        $url = $response->json('url');
        $this->assertIsString($url);
        $this->assertStringContainsString('/storage/', $url);
    }
}

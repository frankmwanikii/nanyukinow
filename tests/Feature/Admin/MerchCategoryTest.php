<?php

namespace Tests\Feature\Admin;

use App\Models\MerchCategory;
use App\Models\MerchProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MerchCategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_merch_category(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAsAdmin($admin)
            ->post(route('admin.merch-categories.store'), [
                'name' => 'Stickers',
                'sort_order' => 4,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('merch_categories', [
            'name' => 'Stickers',
            'slug' => 'stickers',
            'sort_order' => 4,
        ]);
    }

    public function test_admin_cannot_delete_category_with_products(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MerchCategory::query()->create([
            'name' => 'Apparel',
            'slug' => 'apparel',
            'sort_order' => 1,
        ]);
        MerchProduct::factory()->withCategory($category)->create();

        $this->actingAsAdmin($admin)
            ->from(route('admin.merch-categories.index'))
            ->delete(route('admin.merch-categories.destroy', $category))
            ->assertRedirect(route('admin.merch-categories.index'))
            ->assertSessionHasErrors('category');

        $this->assertDatabaseHas('merch_categories', ['id' => $category->id]);
    }
}

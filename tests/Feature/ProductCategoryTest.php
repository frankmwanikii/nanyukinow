<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductCategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_create_product_categories(): void
    {
        $this->postJson(route('account.product-categories.store'), [
            'name' => 'Tees',
        ])->assertUnauthorized();
    }

    public function test_user_can_create_product_category(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Tees',
            ])
            ->assertCreated()
            ->assertJsonPath('category.name', 'Tees')
            ->assertJsonPath('category.slug', 'tees');

        $this->assertDatabaseHas('product_categories', [
            'name' => 'Tees',
            'slug' => 'tees',
        ]);
    }

    public function test_creating_the_same_category_returns_existing(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Dairy',
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Dairy',
            ])
            ->assertCreated()
            ->assertJsonPath('category.slug', 'dairy');

        $this->assertDatabaseCount('product_categories', 1);
    }

    public function test_category_libraries_do_not_include_other_sections(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Hoodies',
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Branding',
                'category_type' => 'services_portfolio',
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->get(route('account.listings.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('productCategories', 1)
                ->where('productCategories.0.name', 'Hoodies')
                ->has('portfolioCategories', 1)
                ->where('portfolioCategories.0.name', 'Branding'));
    }

    public function test_same_named_categories_can_exist_in_separate_sections(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Websites',
            ])
            ->assertCreated()
            ->assertJsonPath('category.slug', 'websites');

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Websites',
                'category_type' => 'services_portfolio',
            ])
            ->assertCreated()
            ->assertJsonPath('category.name', 'Websites');

        $this->assertDatabaseCount('product_categories', 2);
        $this->assertDatabaseHas('product_categories', [
            'name' => 'Websites',
            'category_type' => 'shopping',
        ]);
        $this->assertDatabaseHas('product_categories', [
            'name' => 'Websites',
            'category_type' => 'services_portfolio',
        ]);
    }

    public function test_category_type_rejects_unknown_sections(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Not a valid section',
                'category_type' => 'events',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['category_type']);

        $this->assertDatabaseCount('product_categories', 0);
    }

    public function test_name_is_required(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => '',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    public function test_listing_form_includes_product_categories(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('account.product-categories.store'), [
                'name' => 'Hoodies',
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->get(route('account.listings.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Account/Listings/Form')
                ->has('productCategories', 1)
                ->where('productCategories.0.name', 'Hoodies'));
    }
}

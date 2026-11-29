<?php

namespace Database\Factories;

use App\Models\MerchCategory;
use App\Models\MerchProduct;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<MerchProduct>
 */
class MerchProductFactory extends Factory
{
    protected $model = MerchProduct::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->words(3, true);

        return [
            'merch_category_id' => null,
            'name' => Str::title($name),
            'slug' => Str::slug($name).'-'.fake()->unique()->numerify('###'),
            'description' => fake()->paragraph(),
            'price' => fake()->numberBetween(800, 6500),
            'compare_at_price' => null,
            'image_url' => 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
            'gallery' => [],
            'colors' => ['Olive', 'Sand'],
            'sizes' => ['S', 'M', 'L', 'XL'],
            'stock_status' => MerchProduct::STOCK_IN_STOCK,
            'is_published' => false,
            'is_featured' => false,
            'sort_order' => 0,
            'buy_url' => null,
            'published_at' => null,
        ];
    }

    public function published(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_published' => true,
            'published_at' => now()->subDay(),
        ]);
    }

    public function featured(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_featured' => true,
        ]);
    }

    public function withCategory(?MerchCategory $category = null): static
    {
        return $this->state(function () use ($category) {
            $resolved = $category ?? MerchCategory::query()->create([
                'name' => 'Apparel',
                'slug' => 'apparel-'.Str::random(5),
                'sort_order' => 0,
            ]);

            return [
                'merch_category_id' => $resolved->id,
            ];
        });
    }
}

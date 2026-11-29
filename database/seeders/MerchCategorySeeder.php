<?php

namespace Database\Seeders;

use App\Models\MerchCategory;
use Illuminate\Database\Seeder;

class MerchCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Apparel', 'slug' => 'apparel', 'sort_order' => 1],
            ['name' => 'Caps & Hats', 'slug' => 'caps-hats', 'sort_order' => 2],
            ['name' => 'Bags', 'slug' => 'bags', 'sort_order' => 3],
            ['name' => 'Stickers', 'slug' => 'stickers', 'sort_order' => 4],
            ['name' => 'Home', 'slug' => 'home', 'sort_order' => 5],
        ];

        foreach ($categories as $category) {
            MerchCategory::query()->updateOrCreate(
                ['slug' => $category['slug']],
                $category,
            );
        }
    }
}

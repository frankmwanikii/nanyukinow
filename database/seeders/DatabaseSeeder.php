<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        $this->call([
            LocationSeeder::class,
            ListingSeeder::class,
            AmenitySeeder::class,
            CategorySubcategorySeeder::class,
            AdminUserSeeder::class,
            StoryCategorySeeder::class,
            StorySeeder::class,
            MerchCategorySeeder::class,
            MerchProductSeeder::class,
        ]);
    }
}

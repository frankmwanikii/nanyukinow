<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('merch_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merch_category_id')
                ->nullable()
                ->constrained('merch_categories')
                ->nullOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->unsignedInteger('price')->default(0);
            $table->unsignedInteger('compare_at_price')->nullable();
            $table->string('image_url')->nullable();
            $table->json('gallery')->nullable();
            $table->json('colors')->nullable();
            $table->json('sizes')->nullable();
            $table->string('stock_status', 32)->default('in_stock');
            $table->boolean('is_published')->default(false);
            $table->boolean('is_featured')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('buy_url')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index(['is_published', 'published_at']);
            $table->index(['merch_category_id', 'is_published']);
            $table->index(['price', 'is_published']);
            $table->index('stock_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('merch_products');
    }
};

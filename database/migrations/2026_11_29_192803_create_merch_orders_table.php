<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('merch_orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 32)->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('customer_name')->nullable();
            $table->string('customer_phone', 32);
            $table->string('customer_email')->nullable();
            $table->json('items');
            $table->unsignedInteger('subtotal')->default(0);
            $table->string('currency', 3)->default('KES');
            $table->string('status', 32)->default('pending');
            $table->string('payment_method', 32)->nullable();
            $table->string('payment_reference')->nullable()->index();
            $table->string('mpesa_receipt')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('merch_orders');
    }
};

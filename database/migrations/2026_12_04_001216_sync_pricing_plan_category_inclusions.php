<?php

use App\Support\PricingCategoryInclusions;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        PricingCategoryInclusions::syncStoredPlans();
    }

    public function down(): void
    {
        // Intentionally left blank: curated inclusion copy should not be reverted.
    }
};

<?php

use App\Support\PublishedListingsCatalogue;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Admin accounts can hold a personal plan marker, but their curated
     * catalogue listings must stay public when that marker expires.
     */
    public function up(): void
    {
        $adminIds = DB::table('users')
            ->where('is_admin', true)
            ->pluck('id');

        if ($adminIds->isEmpty()) {
            return;
        }

        DB::table('listings')
            ->whereIn('user_id', $adminIds)
            ->where('suppressed_by_plan_expiry', true)
            ->update([
                'is_published' => true,
                'suppressed_by_plan_expiry' => false,
                'status' => 'published',
                'updated_at' => now(),
            ]);

        PublishedListingsCatalogue::forget();
    }

    public function down(): void
    {
        // Irreversible data repair.
    }
};

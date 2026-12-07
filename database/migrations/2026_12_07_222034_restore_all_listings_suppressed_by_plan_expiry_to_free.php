<?php

use App\Support\Membership;
use App\Support\PublishedListingsCatalogue;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Expired plans keep listings public on Free. Restore any rows still
     * hidden by the old suppression behaviour.
     */
    public function up(): void
    {
        $promotedIds = DB::table('listings')
            ->where('suppressed_by_plan_expiry', true)
            ->where('priority', '>=', Membership::PROMOTED_PRIORITY)
            ->pluck('id');

        DB::table('listings')
            ->where('suppressed_by_plan_expiry', true)
            ->where(function ($query) {
                $query->whereNull('status')
                    ->orWhere('status', '!=', 'draft');
            })
            ->update([
                'is_published' => true,
                'suppressed_by_plan_expiry' => false,
                'status' => 'published',
                'tier' => Membership::FREE,
                'is_featured' => false,
                'priority' => Membership::listingPriority(Membership::FREE),
                'updated_at' => now(),
            ]);

        if ($promotedIds->isNotEmpty()) {
            DB::table('listings')
                ->whereIn('id', $promotedIds)
                ->update([
                    'priority' => Membership::PROMOTED_PRIORITY,
                    'updated_at' => now(),
                ]);
        }

        PublishedListingsCatalogue::forget();
    }

    public function down(): void
    {
        // Irreversible data repair.
    }
};

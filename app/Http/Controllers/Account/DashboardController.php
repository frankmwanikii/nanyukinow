<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\ListingVerification;
use App\Models\PlanUpgrade;
use App\Support\Membership;
use App\Support\SafeHtml;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $bookmarksCount = 0;
        try {
            $bookmarksCount = $user->bookmarkedListings()
                ->published()
                ->count();
        } catch (\Throwable) {
            $bookmarksCount = 0;
        }

        $pendingUpgrade = PlanUpgrade::query()
            ->where('user_id', $user->id)
            ->where('status', PlanUpgrade::STATUS_PENDING)
            ->latest()
            ->first();

        $rejectedVerifications = $user->listings()
            ->with('latestVerification')
            ->where('is_verified', false)
            ->where('is_published', true)
            ->where('status', 'published')
            ->latest()
            ->get()
            ->filter(fn ($listing) => $listing->latestVerification?->status === ListingVerification::STATUS_REJECTED)
            ->values()
            ->map(function ($listing) {
                $notes = $listing->latestVerification?->admin_notes;
                $sanitized = filled($notes) ? SafeHtml::sanitizeMessage($notes) : '';

                return [
                    'id' => $listing->id,
                    'title' => $listing->title,
                    'slug' => $listing->slug,
                    'verification_notes' => $sanitized !== '' ? $sanitized : null,
                ];
            })
            ->all();

        return Inertia::render('Account/Index', [
            'plan' => Membership::planSummary($user),
            'bookmarksCount' => $bookmarksCount,
            'pendingUpgrade' => $pendingUpgrade?->toMemberArray(),
            'rejectedVerifications' => $rejectedVerifications,
        ]);
    }
}

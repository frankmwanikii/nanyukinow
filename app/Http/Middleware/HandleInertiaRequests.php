<?php

namespace App\Http\Middleware;

use App\Models\Conversation;
use App\Models\ListingClaim;
use App\Models\ListingReport;
use App\Models\ListingReview;
use App\Models\ListingVerification;
use App\Models\SiteSetting;
use App\Models\SupportTicket;
use App\Support\AdminArea;
use App\Support\AdminNotifications;
use App\Support\CategoryTaxonomy;
use App\Support\MemberMessages;
use App\Support\MemberNotifications;
use App\Support\Membership;
use App\Support\UserAvatar;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;
use Inertia\Support\Header;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Inertia JSON must not be stored. A cached copy of this response can be
     * served as the document, so the browser shows raw JSON until a refresh.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = parent::handle($request, $next);

        // LiteSpeed's private cache does not vary on X-Inertia, so a cached
        // Inertia payload is replayed when the browser refreshes the listing.
        $response->headers->set('X-LiteSpeed-Cache-Control', 'no-cache');

        if ($request->header(Header::INERTIA) || $request->routeIs('home')) {
            $response->headers->set('Cache-Control', 'no-store, private');
        }

        return $response;
    }

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $isAdminArea = AdminArea::requestIsAdmin($request);

        return [
            ...parent::share($request),
            'auth' => function () use ($request, $isAdminArea) {
                $user = $isAdminArea
                    ? $request->user('admin')
                    : $request->user('web');

                if (! $user) {
                    return ['user' => null];
                }

                $bookmarkIds = [];

                if (! $isAdminArea) {
                    try {
                        $userId = (int) $user->id;
                        $bookmarkIds = Cache::remember(
                            'user.'.$userId.'.bookmark_ids',
                            120,
                            fn () => $user
                                ->bookmarkedListings()
                                ->pluck('listings.id')
                                ->map(fn ($id) => (int) $id)
                                ->values()
                                ->all(),
                        );
                    } catch (Throwable) {
                        $bookmarkIds = [];
                    }
                }

                return [
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'username' => $user->username,
                        'email' => $user->email,
                        'email_verified' => $user->hasVerifiedEmail(),
                        'phone' => $user->phone,
                        'phone_verified' => $user->hasVerifiedPhone(),
                        'needs_phone_verification' => ! $user->hasVerifiedPhone()
                            && ! $request->session()->get('phone_verification_dismissed'),
                        'avatar_url' => UserAvatar::publicUrl($user->avatar_url),
                        'is_admin' => (bool) $user->is_admin,
                        'staff_role' => $user->staffRoleValue(),
                        'can_manage_stories' => $user->canManageStories(),
                        'plan' => $user->effectivePlan(),
                        'plan_label' => Membership::label($user->effectivePlan()),
                        'listings_remaining' => $isAdminArea
                            ? null
                            : Membership::remainingSlots($user),
                        'bookmarkedListingIds' => $bookmarkIds,
                    ],
                ];
            },
            'likedListingIds' => function () use ($request, $isAdminArea) {
                if ($isAdminArea) {
                    return [];
                }

                return array_values(array_map(
                    'intval',
                    $request->session()->get('liked_listing_ids', []),
                ));
            },
            'flash' => [
                'status' => fn () => $request->session()->get('status'),
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'notifications' => function () use ($request, $isAdminArea) {
                if ($isAdminArea) {
                    return [
                        'unread_count' => 0,
                        'recent' => [],
                    ];
                }

                return MemberNotifications::forUser($request->user('web'));
            },
            'messages' => function () use ($request, $isAdminArea) {
                if ($isAdminArea) {
                    return [
                        'unread_count' => 0,
                        'recent' => [],
                    ];
                }

                return MemberMessages::forUser($request->user('web'));
            },
            'mapProvider' => function () {
                $value = SiteSetting::getValue('map_provider', 'google');

                return $value === 'leaflet' ? 'leaflet' : 'google';
            },
            'mapsApiKey' => function () {
                $fromSettings = trim((string) SiteSetting::getValue('google_maps_api_key', ''));
                if ($fromSettings !== '') {
                    return $fromSettings;
                }

                return (string) (config('services.google.maps_key') ?: '');
            },
            'directoryCategories' => function () use ($isAdminArea) {
                if ($isAdminArea) {
                    return [];
                }

                try {
                    return CategoryTaxonomy::forNavigation();
                } catch (Throwable) {
                    return [];
                }
            },
            'siteContact' => function () {
                try {
                    $phone = trim((string) SiteSetting::getValue('contact_phone', ''));
                    $phoneAlt = trim((string) SiteSetting::getValue('contact_phone_alt', '0720 299 423'));
                    $email = trim((string) SiteSetting::getValue(
                        'contact_email',
                        (string) config('mail.from.address', 'hello@nanyukinow.co.ke'),
                    ));

                    $normalizePhone = static function (string $value): ?string {
                        if ($value === '' || $value === '+254 700 000 000') {
                            return null;
                        }

                        return $value;
                    };

                    return [
                        'phone' => $normalizePhone($phone),
                        'phone_alt' => $normalizePhone($phoneAlt),
                        'email' => $email !== '' ? $email : 'hello@nanyukinow.co.ke',
                    ];
                } catch (Throwable) {
                    return [
                        'phone' => null,
                        'phone_alt' => '0720 299 423',
                        'email' => 'hello@nanyukinow.co.ke',
                    ];
                }
            },
            'adminInbox' => function () use ($request, $isAdminArea) {
                if (! $isAdminArea || ! $request->user('admin')?->is_admin) {
                    return [
                        'unread_count' => 0,
                        'message_unread' => 0,
                        'alert_count' => 0,
                        'messages' => [],
                        'alerts' => [],
                    ];
                }

                return AdminNotifications::inbox();
            },
            'pendingClaims' => function () use ($request) {
                if (! $request->user('admin')?->is_admin) {
                    return 0;
                }

                try {
                    return Cache::remember('admin.badge.pending_claims', 30, fn () => ListingClaim::query()
                        ->where('status', ListingClaim::STATUS_PENDING)
                        ->count());
                } catch (Throwable) {
                    return 0;
                }
            },
            'pendingVerifications' => function () use ($request) {
                if (! $request->user('admin')?->is_admin) {
                    return 0;
                }

                try {
                    return Cache::remember('admin.badge.pending_verifications', 30, fn () => ListingVerification::query()
                        ->where('status', ListingVerification::STATUS_PENDING)
                        ->count());
                } catch (Throwable) {
                    return 0;
                }
            },
            'pendingReports' => function () use ($request) {
                if (! $request->user('admin')?->is_admin) {
                    return 0;
                }

                try {
                    return Cache::remember('admin.badge.pending_reports', 30, fn () => ListingReport::query()
                        ->where('status', ListingReport::STATUS_PENDING)
                        ->count());
                } catch (Throwable) {
                    return 0;
                }
            },
            'pendingReviews' => function () use ($request) {
                if (! $request->user('admin')?->is_admin) {
                    return 0;
                }

                try {
                    return Cache::remember('admin.badge.pending_reviews', 30, fn () => ListingReview::query()
                        ->where('is_published', false)
                        ->count());
                } catch (Throwable) {
                    return 0;
                }
            },
            'inboxMessages' => function () use ($request) {
                if (! $request->user('admin')?->is_admin) {
                    return 0;
                }

                try {
                    return Cache::remember('admin.badge.inbox_messages', 30, fn () => Conversation::query()
                        ->where('admin_status', 'new')
                        ->count());
                } catch (Throwable) {
                    return 0;
                }
            },
            'openTickets' => function () use ($request) {
                if (! $request->user('admin')?->is_admin) {
                    return 0;
                }

                try {
                    return (int) Cache::remember('admin.badge.open_tickets', 30, fn () => SupportTicket::query()
                        ->where('status', SupportTicket::STATUS_OPEN)
                        ->count());
                } catch (Throwable) {
                    return 0;
                }
            },
        ];
    }
}

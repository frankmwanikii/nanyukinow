<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\SaveListingDraftRequest;
use App\Http\Requests\Account\StoreListingRequest;
use App\Http\Requests\Account\UpdateListingRequest;
use App\Models\Amenity;
use App\Models\Category;
use App\Models\Listing;
use App\Models\ListingVerification;
use App\Models\ProductCategory;
use App\Models\StayGallerySpace;
use App\Support\BookingLink;
use App\Support\CategoryKey;
use App\Support\CategoryTaxonomy;
use App\Support\ClaimPlanGrace;
use App\Support\CuisineSuggestions;
use App\Support\EatDrinkTierFeatures;
use App\Support\EventsTierFeatures;
use App\Support\ListingBranches;
use App\Support\ListingGallery;
use App\Support\ListingMedia;
use App\Support\ListingSlug;
use App\Support\ListingSubcategories;
use App\Support\Membership;
use App\Support\PropertiesTierFeatures;
use App\Support\SafeHtml;
use App\Support\ServicesTierFeatures;
use App\Support\ShoppingTierFeatures;
use App\Support\StayTierFeatures;
use App\Support\ThingsToDoTierFeatures;
use App\Support\TicketOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ListingController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $listings = $user->listings()
            ->with(['category:id,name,slug', 'latestVerification'])
            ->latest()
            ->get()
            ->map(fn (Listing $listing) => $this->listingTablePayload($listing));

        return Inertia::render('Account/Listings/Index', [
            'plan' => Membership::planSummary($user),
            'listings' => $listings,
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        $draft = Listing::query()
            ->where('user_id', $user->id)
            ->where('status', 'draft')
            ->latest('updated_at')
            ->first();

        if (! $draft && ! Membership::canCreateListing($user)) {
            return redirect()
                ->route('account.listings.index')
                ->with('error', 'You have reached your listing limit. Upgrade your plan to add more.');
        }

        return Inertia::render('Account/Listings/Form', [
            'listing' => $draft ? $this->listingFormPayload($draft) : null,
            'categories' => $this->categories(),
            'amenities' => $this->amenitiesPayload(),
            'cuisineSuggestions' => CuisineSuggestions::discovered(),
            'productCategories' => $this->productCategoriesPayload(),
            'portfolioCategories' => $this->productCategoriesPayload(
                ProductCategory::TYPE_SERVICES_PORTFOLIO,
            ),
            'stayGallerySpaces' => $this->stayGallerySpacesPayload(),
            'plan' => Membership::planSummary($user),
            'allowedTiers' => Membership::allowedTiersFor($user),
            'isDraft' => (bool) $draft,
        ]);
    }

    public function saveDraft(SaveListingDraftRequest $request, ?Listing $listing = null): JsonResponse
    {
        $user = $request->user();

        if ($listing) {
            $this->authorize('update', $listing);
            abort_unless($listing->status === 'draft', 422, 'Only drafts can be auto-saved this way.');
        } else {
            $listing = Listing::query()
                ->where('user_id', $user->id)
                ->where('status', 'draft')
                ->latest('updated_at')
                ->first();
        }

        $data = $request->validated();
        $tier = Membership::normalize($data['tier'] ?? $user->effectivePlan());

        if (! Membership::canUseTier($user, $tier)) {
            $tier = Membership::FREE;
        }

        if (! $listing) {
            if (! Membership::canCreateListing($user)) {
                return response()->json([
                    'message' => 'Listing limit reached.',
                ], 422);
            }

            $title = trim((string) ($data['title'] ?? '')) ?: 'Untitled draft';

            $listing = Listing::query()->create([
                'user_id' => $user->id,
                'title' => $title,
                'slug' => ListingSlug::make($title),
                'category_id' => $data['category_id'] ?? null,
                'location' => $data['location'] ?? 'Nanyuki',
                'tier' => $tier,
                'status' => 'draft',
                'claim_status' => 'claimed',
                'is_published' => false,
                'is_featured' => false,
                'is_trending' => false,
                'priority' => 0,
            ]);
        }

        $title = trim((string) ($data['title'] ?? '')) ?: ($listing->title ?: 'Untitled draft');

        $payload = $this->buildListingPayload($request, [
            ...$data,
            'title' => $title,
            'category_id' => $data['category_id'] ?? $listing->category_id,
        ], $listing);

        // Keep the draft slug stable while autosaving. Renaming the slug mid-edit
        // 404s the next autosave that still posts to the previous slug.
        $listing->update([
            ...$payload,
            'slug' => $listing->slug ?: ListingSlug::make($title, $listing->id),
            'tier' => $tier,
            'status' => 'draft',
            'is_published' => false,
        ]);

        CuisineSuggestions::forgetCache();

        return response()->json([
            'listing' => $this->listingFormPayload($listing->fresh()),
            'saved_at' => now()->toIso8601String(),
        ]);
    }

    public function store(StoreListingRequest $request): RedirectResponse
    {
        $user = $request->user();

        if ($redirect = $this->redirectUnlessPhoneVerified($request)) {
            return $redirect;
        }

        if (! Membership::canCreateListing($user)) {
            return back()->with('error', 'You have reached your listing limit. Upgrade to add more listings.');
        }

        $data = $request->validated();
        $tier = Membership::normalize($data['tier']);

        if (! Membership::canUseTier($user, $tier)) {
            return back()->withErrors(['tier' => 'Your plan does not include that listing tier.']);
        }

        $payload = $this->buildListingPayload($request, $data);

        $listing = Listing::query()->create([
            ...$payload,
            'user_id' => $user->id,
            'slug' => ListingSlug::make($data['title']),
            'tier' => $tier,
            'status' => 'pending',
            'claim_status' => 'claimed',
            'is_published' => false,
            'is_featured' => in_array($tier, [Membership::STANDARD, Membership::PREMIUM], true),
            'is_trending' => false,
            'priority' => Membership::listingPriority($tier),
        ]);

        $this->bumpAmenityUsage($payload['amenities'] ?? []);
        CuisineSuggestions::forgetCache();

        return redirect()
            ->route('account.listings.index')
            ->with('success', "“{$listing->title}” submitted for review.");
    }

    public function edit(Request $request, Listing $listing): Response|RedirectResponse
    {
        $this->authorize('update', $listing);

        return Inertia::render('Account/Listings/Form', [
            'listing' => $this->listingFormPayload($listing),
            'categories' => $this->categories(),
            'amenities' => $this->amenitiesPayload(),
            'cuisineSuggestions' => CuisineSuggestions::discovered(),
            'productCategories' => $this->productCategoriesPayload(),
            'portfolioCategories' => $this->productCategoriesPayload(
                ProductCategory::TYPE_SERVICES_PORTFOLIO,
            ),
            'stayGallerySpaces' => $this->stayGallerySpacesPayload(),
            'plan' => Membership::planSummary($request->user()),
            'allowedTiers' => Membership::allowedTiersFor($request->user()),
            'isDraft' => $listing->status === 'draft',
        ]);
    }

    public function update(UpdateListingRequest $request, Listing $listing): RedirectResponse
    {
        $this->authorize('update', $listing);

        $data = $request->validated();
        $tier = Membership::normalize($data['tier']);

        if (! Membership::canUseTier($request->user(), $tier)) {
            return back()->withErrors(['tier' => 'Your plan does not include that listing tier.']);
        }

        $payload = $this->buildListingPayload($request, $data, $listing);
        $wasDraft = $listing->status === 'draft';

        if ($wasDraft) {
            if ($redirect = $this->redirectUnlessPhoneVerified($request, $listing)) {
                return $redirect;
            }
        }

        $nextSlug = ListingSlug::resolve(
            $data['title'],
            $listing->id,
            $listing->slug,
            $listing->title,
        );

        $listing->update([
            ...$payload,
            'slug' => $nextSlug,
            'tier' => $tier,
            'status' => $wasDraft ? 'pending' : $listing->status,
            'is_published' => $wasDraft ? false : $listing->is_published,
            'is_featured' => in_array($tier, [Membership::STANDARD, Membership::PREMIUM], true),
            'priority' => Membership::isPromotedPriority($listing->priority)
                ? (int) $listing->priority
                : Membership::listingPriority($tier),
            ...(
                $wasDraft
                    ? [
                        'review_notes' => null,
                        'review_notes_at' => null,
                        'review_notes_by' => null,
                    ]
                    : []
            ),
        ]);

        $this->bumpAmenityUsage($payload['amenities'] ?? []);
        CuisineSuggestions::forgetCache();

        return redirect()
            ->route('account.listings.index')
            ->with(
                'success',
                $wasDraft
                    ? "“{$listing->title}” submitted for review."
                    : 'Listing updated.',
            );
    }

    public function destroy(Request $request, Listing $listing): RedirectResponse
    {
        $this->authorize('delete', $listing);

        $title = $listing->title;
        $listing->delete();
        CuisineSuggestions::forgetCache();

        return redirect()
            ->route('account.listings.index')
            ->with('success', "“{$title}” deleted.");
    }

    /**
     * @return array<string, mixed>
     */
    private function redirectUnlessPhoneVerified(Request $request, ?Listing $listing = null): ?RedirectResponse
    {
        $user = $request->user();

        if ($user && $user->hasVerifiedPhone()) {
            return null;
        }

        $request->session()->flash('phone_verification_required', true);

        if ($listing) {
            $request->session()->put(
                'url.intended',
                route('account.listings.edit', $listing, absolute: false),
            );
        } elseif (! $request->session()->has('url.intended')) {
            $request->session()->put(
                'url.intended',
                route('account.listings.create', absolute: false),
            );
        }

        return redirect()
            ->route('phone.verification.notice')
            ->with('error', 'Verify your mobile number before you submit a listing for review.');
    }

    private function listingTablePayload(Listing $listing): array
    {
        $graceActive = ClaimPlanGrace::isActive($listing);

        $latestVerification = $listing->latestVerification;
        $verificationStatus = $latestVerification?->status;
        $canRequestVerification = (bool) $listing->is_published
            && $listing->status === 'published'
            && ! $listing->is_verified
            && $verificationStatus !== ListingVerification::STATUS_PENDING;

        $verificationNotes = null;
        if (
            $verificationStatus === ListingVerification::STATUS_REJECTED
            && filled($latestVerification?->admin_notes)
        ) {
            $sanitized = SafeHtml::sanitizeMessage($latestVerification->admin_notes);
            $verificationNotes = $sanitized !== '' ? $sanitized : null;
        }

        return [
            'id' => $listing->id,
            'title' => $listing->title,
            'slug' => $listing->slug,
            'status' => $listing->status,
            'tier' => $listing->tier,
            'tier_label' => Membership::badgeLabel($listing->tier),
            'is_published' => $listing->is_published,
            'is_verified' => (bool) $listing->is_verified,
            'verification_status' => $verificationStatus,
            'verification_notes' => $verificationNotes,
            'can_request_verification' => $canRequestVerification,
            'category' => $listing->category?->name,
            'image_url' => $listing->image_url,
            'updated_at' => $listing->updated_at?->toIso8601String(),
            'expires_at' => $listing->expires_at?->toIso8601String(),
            'published_at' => $listing->published_at?->toIso8601String(),
            'is_expired' => $listing->isExpired(),
            'claim_grace_ends_at' => $graceActive
                ? $listing->claim_grace_ends_at?->toIso8601String()
                : null,
            'claim_grace_active' => $graceActive,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function buildListingPayload(Request $request, array $data, ?Listing $existing = null): array
    {
        $categoryId = $data['category_id'] ?? $existing?->category_id;
        $categorySlug = $categoryId
            ? Category::query()->whereKey($categoryId)->value('slug')
            : null;
        $categoryKey = CategoryKey::fromSlug($categorySlug);
        $isEvent = $categoryKey === 'events';

        $galleryEntries = is_array($data['gallery_urls'] ?? null) ? $data['gallery_urls'] : [];
        $galleryFiles = $request->hasFile('gallery_files')
            ? array_values(array_filter($request->file('gallery_files') ?: []))
            : [];
        $galleryFileMeta = is_array($data['gallery_file_meta'] ?? null)
            ? $data['gallery_file_meta']
            : [];
        $galleryUrls = ListingGallery::fromRequest(
            $galleryEntries,
            $galleryFiles,
            $galleryFileMeta,
            is_array($existing?->gallery) ? $existing->gallery : [],
            eventPhotos: $isEvent,
        );

        $imageUrl = ListingMedia::persistPublicUrl(
            $data['image_url'] ?? null,
            'listings/covers',
            $existing?->image_url,
        ) ?? ListingMedia::normalizePublicUrl($existing?->image_url);
        if ($request->hasFile('cover')) {
            if (! $isEvent && $existing?->image_url) {
                ListingMedia::delete($existing->image_url);
            }
            $imageUrl = ListingMedia::storeOrFail($request->file('cover'), 'listings/covers', 'cover');
        }

        $logoUrl = ListingMedia::persistPublicUrl(
            $data['logo_url'] ?? null,
            'listings/logos',
            $existing?->logo_url,
        ) ?? ListingMedia::normalizePublicUrl($existing?->logo_url);
        if ($request->hasFile('logo')) {
            if ($existing?->logo_url) {
                ListingMedia::delete($existing->logo_url);
            }
            $logoUrl = ListingMedia::storeOrFail($request->file('logo'), 'listings/logos', 'logo');
        }

        $posterUrl = ListingMedia::persistPublicUrl(
            $data['event_poster_url'] ?? null,
            'listings/posters',
            $existing?->event_poster_url,
        ) ?? ListingMedia::normalizePublicUrl($existing?->event_poster_url);
        if ($request->hasFile('event_poster')) {
            if (! $isEvent && $existing?->event_poster_url) {
                ListingMedia::delete($existing->event_poster_url);
            }
            $posterUrl = ListingMedia::storeOrFail(
                $request->file('event_poster'),
                'listings/posters',
                'event_poster',
            );
        }

        $amenities = array_values(array_unique(array_filter(
            array_map(fn ($a) => is_string($a) ? trim($a) : '', $data['amenities'] ?? []),
        )));

        $tier = Membership::normalize($data['tier'] ?? $existing?->tier);

        if ($isEvent) {
            [$imageUrl, $posterUrl] = ListingMedia::syncEventCoverAndPoster(
                $imageUrl,
                $posterUrl,
                $existing,
                coverCleared: ! $request->hasFile('cover') && array_key_exists('image_url', $data) && blank($data['image_url']),
            );
        }

        $payload = [
            'title' => $data['title'] ?? $existing?->title ?? 'Untitled draft',
            'category_id' => $categoryId,
            'subcategory' => ListingSubcategories::normalize($data['subcategory'] ?? null) ?: null,
            'property_type' => $data['property_type'] ?? null,
            'location' => $data['location'] ?? null,
            'city' => $data['city'] ?? null,
            'tagline' => $data['tagline'] ?? $existing?->tagline,
            'description' => array_key_exists('description', $data)
                ? $data['description']
                : $existing?->description,
            'phone' => $data['phone'] ?? null,
            'whatsapp' => $data['whatsapp'] ?? null,
            'email' => $data['email'] ?? null,
            'website' => $data['website'] ?? null,
            'address' => $data['address'] ?? null,
            'venue' => $data['venue'] ?? null,
            'latitude' => isset($data['latitude']) && $data['latitude'] !== ''
                ? (float) $data['latitude']
                : null,
            'longitude' => isset($data['longitude']) && $data['longitude'] !== ''
                ? (float) $data['longitude']
                : null,
            'branches' => array_key_exists('branches', $data)
                ? ListingBranches::normalize($data['branches'])
                : $existing?->branches,
            'price_range' => $data['price_range'] ?? null,
            'image_url' => $imageUrl,
            'logo_url' => $logoUrl,
            'event_poster_url' => $posterUrl,
            'gallery' => $galleryUrls,
            'amenities' => $amenities,
            'hours' => $data['hours'] ?? null,
            'social_links' => $this->normalizeSocialLinks($data['social_links'] ?? null),
            'details' => $data['details'] ?? null,
            'start_at' => filled($data['start_at'] ?? null) ? $data['start_at'] : null,
            'end_at' => filled($data['end_at'] ?? null) ? $data['end_at'] : null,
            'ticket_options' => $data['ticket_options'] ?? null,
            'ticket_price' => $data['ticket_price'] ?? null,
            'early_bird_price' => $data['early_bird_price'] ?? null,
            'gate_price' => $data['gate_price'] ?? null,
            'ticket_url' => $data['ticket_url'] ?? null,
        ];

        $payload = TicketOptions::applyToListingPayload($payload);

        $payload = EatDrinkTierFeatures::applyToPayload($payload, $tier, $categoryKey);
        $payload = StayTierFeatures::applyToPayload($payload, $tier, $categoryKey);
        $payload = ShoppingTierFeatures::applyToPayload($payload, $tier, $categoryKey);
        $payload = PropertiesTierFeatures::applyToPayload($payload, $tier, $categoryKey);
        $payload = ThingsToDoTierFeatures::applyToPayload($payload, $tier, $categoryKey);
        $payload = ServicesTierFeatures::applyToPayload($payload, $tier, $categoryKey);
        $payload = EventsTierFeatures::applyToPayload($payload, $tier, $categoryKey);

        return BookingLink::normalizePayload($payload);
    }

    /**
     * @param  array<string, mixed>|null  $social
     * @return array<string, mixed>|null
     */
    private function normalizeSocialLinks(?array $social): ?array
    {
        if ($social === null) {
            return null;
        }

        $links = [];
        foreach ($social['links'] ?? [] as $item) {
            if (! is_array($item)) {
                continue;
            }
            $url = trim((string) ($item['url'] ?? ''));
            if ($url === '') {
                continue;
            }
            $label = trim((string) ($item['label'] ?? ''));
            $links[] = [
                'label' => $label !== '' ? $label : 'Website',
                'url' => $url,
            ];
        }

        return [
            'instagram' => filled($social['instagram'] ?? null) ? trim((string) $social['instagram']) : null,
            'facebook' => filled($social['facebook'] ?? null) ? trim((string) $social['facebook']) : null,
            'tiktok' => filled($social['tiktok'] ?? null) ? trim((string) $social['tiktok']) : null,
            'youtube' => filled($social['youtube'] ?? null) ? trim((string) $social['youtube']) : null,
            'linkedin' => filled($social['linkedin'] ?? null) ? trim((string) $social['linkedin']) : null,
            'x' => filled($social['x'] ?? null) ? trim((string) $social['x']) : null,
            'links' => $links,
        ];
    }

    /**
     * @param  list<string>  $amenities
     */
    private function bumpAmenityUsage(array $amenities): void
    {
        foreach ($amenities as $slugOrName) {
            $amenity = Amenity::query()
                ->where(function ($query) use ($slugOrName) {
                    $query->where('slug', $slugOrName)
                        ->orWhereRaw('LOWER(name) = ?', [mb_strtolower($slugOrName)]);
                })
                ->first();

            if ($amenity) {
                $amenity->increment('usage_count');
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function listingFormPayload(Listing $listing): array
    {
        return [
            'id' => $listing->id,
            'title' => $listing->title,
            'slug' => $listing->slug,
            'category_id' => $listing->category_id,
            'subcategory' => $listing->subcategory ?: [],
            'property_type' => $listing->property_type,
            'location' => $listing->location,
            'city' => $listing->city,
            'tagline' => $listing->tagline,
            'description' => $listing->description,
            'phone' => $listing->phone,
            'whatsapp' => $listing->whatsapp,
            'email' => $listing->email,
            'website' => $listing->website,
            'address' => $listing->address,
            'venue' => $listing->venue,
            'latitude' => $listing->latitude,
            'longitude' => $listing->longitude,
            'branches' => $listing->branches ?? [],
            'price_range' => $listing->price_range,
            'image_url' => ListingMedia::normalizePublicUrl($listing->image_url),
            'logo_url' => ListingMedia::normalizePublicUrl($listing->logo_url),
            'event_poster_url' => ListingMedia::normalizePublicUrl($listing->event_poster_url),
            'gallery' => $listing->gallery ?? [],
            'amenities' => $listing->amenities ?? [],
            'hours' => $listing->hours ?? [],
            'social_links' => $listing->social_links ?? [],
            'details' => $listing->details ?? [],
            'start_at' => $listing->start_at?->format('Y-m-d\TH:i'),
            'end_at' => $listing->end_at?->format('Y-m-d\TH:i'),
            'ticket_options' => TicketOptions::forForm(
                $listing->ticket_options,
                $listing->ticket_price,
                $listing->early_bird_price,
                $listing->gate_price,
            ),
            'ticket_price' => $listing->ticket_price,
            'early_bird_price' => $listing->early_bird_price,
            'gate_price' => $listing->gate_price,
            'ticket_url' => $listing->ticket_url,
            'tier' => $listing->tier,
            'status' => $listing->status,
            'is_published' => $listing->is_published,
            'review_notes' => $listing->review_notes,
            'review_notes_at' => $listing->review_notes_at?->toIso8601String(),
        ];
    }

    /**
     * @return list<array{id:int,name:string,slug:string,key:string}>
     */
    private function categories(): array
    {
        if (! Category::query()->exists()) {
            foreach ([
                ['name' => 'Eat & Drink', 'slug' => 'eatDrink', 'sort_order' => 1],
                ['name' => 'Stay', 'slug' => 'stay', 'sort_order' => 2],
                ['name' => 'Things to do', 'slug' => 'thingsToDo', 'sort_order' => 3],
                ['name' => 'Services', 'slug' => 'services', 'sort_order' => 4],
                ['name' => 'Shopping', 'slug' => 'shopping', 'sort_order' => 5],
                ['name' => 'Properties', 'slug' => 'properties', 'sort_order' => 6],
                ['name' => 'Events', 'slug' => 'events', 'sort_order' => 7],
            ] as $row) {
                Category::query()->firstOrCreate(['slug' => $row['slug']], $row);
            }
        }

        $byKey = CategoryTaxonomy::subcategoriesByKey();

        return Category::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(function (Category $c) use ($byKey) {
                $key = CategoryKey::fromSlug($c->slug);

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'slug' => $c->slug,
                    'key' => $key,
                    'subcategories' => $key ? ($byKey[$key] ?? []) : [],
                ];
            })
            ->all();
    }

    /**
     * @return list<array{id:int,name:string,slug:string,category_key:?string}>
     */
    private function amenitiesPayload(): array
    {
        return Amenity::query()
            ->where('is_active', true)
            ->orderByDesc('usage_count')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'icon_key', 'category_key'])
            ->map(fn (Amenity $a) => [
                'id' => $a->id,
                'name' => $a->name,
                'slug' => $a->slug,
                'icon_key' => $a->icon_key,
                'category_key' => $a->category_key,
            ])
            ->all();
    }

    /**
     * @return list<array{id:int,name:string,slug:string}>
     */
    private function productCategoriesPayload(
        string $categoryType = ProductCategory::TYPE_SHOPPING,
    ): array {
        return ProductCategory::query()
            ->where('category_type', $categoryType)
            ->where('is_active', true)
            ->orderByDesc('usage_count')
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (ProductCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
            ])
            ->all();
    }

    /**
     * @return list<array{id:int,name:string,slug:string}>
     */
    private function stayGallerySpacesPayload(): array
    {
        return StayGallerySpace::query()
            ->where('is_active', true)
            ->orderByDesc('usage_count')
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (StayGallerySpace $space) => [
                'id' => $space->id,
                'name' => $space->name,
                'slug' => $space->slug,
            ])
            ->all();
    }
}

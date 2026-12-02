<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class NyukiChatTest extends TestCase
{
    use RefreshDatabase;

    private function makeListing(array $overrides = []): Listing
    {
        $owner = User::factory()->create();
        $category = Category::query()->firstOrCreate(['slug' => 'eat-drink'], [
            'name' => 'Eat & Drink',
            'sort_order' => 1,
        ]);

        return Listing::query()->create(array_merge([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Root North Cafe',
            'slug' => 'root-north-cafe',
            'location' => 'Timau',
            'description' => 'Farm-to-table lunch near the Timau road.',
            'tagline' => 'Coffee and highland views',
            'image_url' => '/storage/listings/root-north-cover.jpg',
            'status' => 'published',
            'tier' => 'free',
            'is_published' => true,
            'claim_status' => 'claimed',
        ], $overrides));
    }

    public function test_chat_requires_a_message(): void
    {
        $this->postJson(route('nyuki.chat'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['message']);
    }

    public function test_chat_spells_out_price_ranges_and_preserves_actual_prices(): void
    {
        config(['services.gemini.api_key' => 'test-gemini-key']);
        $this->makeListing(['price_range' => '$$']);
        Http::preventStrayRequests();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [[
                    'text' => "- **Price Range:** $$\n- **Price level**: **$$$**\n- **Price:** \$ 50",
                ]]]]],
            ]),
        ]);

        $this->postJson(route('nyuki.chat'), ['message' => 'What is the price range at Root North Cafe?'])
            ->assertOk()
            ->assertJsonPath('reply', "- **Price Range:** Moderate\n- **Price level**: **Pricey**\n- **Price:** \$ 50");

        Http::assertSent(fn ($request): bool => str_contains(
            data_get($request->data(), 'contents.0.parts.0.text', ''),
            'Price range: Moderate',
        ));
    }

    public function test_photo_request_shows_labelled_listing_photos_without_calling_gemini(): void
    {
        Http::fake();
        config(['services.gemini.api_key' => '']);
        $category = Category::query()->create(['name' => 'Stay', 'slug' => 'stay']);
        $listing = $this->makeListing([
            'title' => 'Razack Homestays',
            'slug' => 'razack-homestays',
            'category_id' => $category->id,
            'image_url' => '/storage/listings/kitchen.webp',
            'gallery' => [
                ['src' => '/storage/listings/kitchen.webp', 'label' => 'Kitchen'],
                ['label' => 'Living room', 'images' => [
                    '/storage/listings/lounge.webp',
                    ['url' => 'https://example.com/window.webp', 'label' => 'Window seat'],
                ]],
                ['src' => 'data:image/webp;base64,invalid'],
                ['src' => '//example.com/untrusted.webp'],
                ['src' => '/storage/'],
            ],
            'details' => ['room_types' => [
                ['title' => 'Double bedroom', 'images' => ['/storage/listings/bedroom.webp']],
            ]],
        ]);

        $this->postJson(route('nyuki.chat'), ['message' => 'Can you show photos of the bedroom at Razack Homestays?'])
            ->assertOk()
            ->assertJsonPath('lookup', 'photos')
            ->assertJsonPath('citations.0.id', $listing->id)
            ->assertJsonPath('citations.0.photos', [
                ['src' => '/storage/listings/bedroom.webp', 'label' => 'Double bedroom'],
                ['src' => '/storage/listings/kitchen.webp', 'label' => 'Kitchen'],
                ['src' => '/storage/listings/lounge.webp', 'label' => 'Living room'],
                ['src' => 'https://example.com/window.webp', 'label' => 'Window seat'],
            ]);

        Http::assertNothingSent();
    }

    public function test_photo_follow_up_uses_the_previously_shown_listing_and_handles_no_photos(): void
    {
        Http::fake();
        $listing = $this->makeListing(['image_url' => null]);
        $this->makeListing(['title' => 'Another cafe', 'slug' => 'another-cafe']);

        $this->postJson(route('nyuki.chat'), [
            'message' => 'Can I see photos of it?',
            'history' => [
                ['role' => 'assistant', 'content' => 'Try Root North Cafe.', 'listing_ids' => [$listing->id]],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('lookup', 'photos')
            ->assertJsonCount(1, 'citations')
            ->assertJsonPath('citations.0.id', $listing->id)
            ->assertJsonCount(0, 'citations.0.photos')
            ->assertJsonPath('reply', 'The matching listing has no photos in the directory yet. You can open the listing for more details.');

        Http::assertNothingSent();
    }

    public function test_photo_request_does_not_show_an_unrelated_or_unpublished_listing(): void
    {
        Http::fake();
        $oldListing = $this->makeListing();
        $this->makeListing([
            'title' => 'Hidden Homestays',
            'slug' => 'hidden-homestays',
            'is_published' => false,
        ]);

        $this->postJson(route('nyuki.chat'), [
            'message' => 'Show me photos at Hidden Homestays',
            'history' => [
                ['role' => 'assistant', 'content' => 'Try Root North Cafe.', 'listing_ids' => [$oldListing->id]],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('lookup', 'photos')
            ->assertJsonCount(0, 'citations')
            ->assertJsonPath('reply', 'Which listing would you like to see? Send me its name and I’ll look for photos.');

        Http::assertNothingSent();
    }

    public function test_chat_returns_service_unavailable_without_gemini_key(): void
    {
        config(['services.gemini.api_key' => '']);

        $this->postJson(route('nyuki.chat'), [
            'message' => 'Where should I eat lunch?',
        ])
            ->assertStatus(503)
            ->assertJsonFragment([
                'message' => 'Nyuki is not connected yet. Add a GEMINI_API_KEY in the server environment.',
            ]);
    }

    public function test_chat_sends_listing_context_to_gemini_and_returns_reply(): void
    {
        config([
            'services.gemini.api_key' => 'test-gemini-key',
            'services.gemini.model' => 'gemini-2.5-flash',
        ]);

        $listing = $this->makeListing();

        Http::preventStrayRequests();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [[
                    'content' => [
                        'parts' => [[
                            'text' => "* **Root North Cafe** (/listings/root-north-cafe) is a calm lunch stop.\n* Another option nearby.",
                        ]],
                    ],
                ]],
            ], 200),
        ]);

        $response = $this->postJson(route('nyuki.chat'), [
            'message' => 'Where should I eat lunch near Timau?',
            'history' => [
                ['role' => 'user', 'content' => 'Hi'],
                ['role' => 'assistant', 'content' => 'Hello from Nyuki.'],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('reply', "- **Root North Cafe** is a calm lunch stop.\n- Another option nearby.")
            ->assertJsonPath('citations.0.slug', $listing->slug)
            ->assertJsonPath('citations.0.title', $listing->title)
            ->assertJsonPath('citations.0.image', '/storage/listings/root-north-cover.jpg')
            ->assertJsonPath('citations.0.photos', [
                ['src' => '/storage/listings/root-north-cover.jpg', 'label' => 'Cover photo'],
            ])
            ->assertJsonPath('follow_ups.0.label', 'Tell me more about Root North Cafe')
            ->assertJsonPath('explore_cta.label', 'Browse Eat & Drink')
            ->assertJsonPath('explore_cta.href', '/explore?category=eatDrink')
            ->assertJsonPath('model', 'gemini-2.5-flash');

        Http::assertSent(function ($request) use ($listing) {
            if (! str_contains($request->url(), 'gemini-2.5-flash:generateContent')) {
                return false;
            }

            $body = $request->data();
            $encoded = json_encode($body);

            return $request->hasHeader('x-goog-api-key', 'test-gemini-key')
                && is_string($encoded)
                && str_contains($encoded, $listing->title)
                && str_contains($encoded, 'Where should I eat lunch near Timau?');
        });
    }

    public function test_chat_handles_gemini_upstream_failure(): void
    {
        config(['services.gemini.api_key' => 'test-gemini-key']);

        Http::preventStrayRequests();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'error' => ['message' => 'boom'],
            ], 500),
        ]);

        $this->postJson(route('nyuki.chat'), [
            'message' => 'Any quiet stays?',
        ])
            ->assertStatus(502)
            ->assertJsonFragment([
                'message' => 'Nyuki could not get an answer right now. Try again shortly.',
            ]);
    }

    public function test_chat_returns_busy_when_gemini_rate_limits(): void
    {
        config(['services.gemini.api_key' => 'test-gemini-key']);

        Http::preventStrayRequests();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'error' => ['message' => 'rate limited'],
            ], 429),
        ]);

        $this->postJson(route('nyuki.chat'), [
            'message' => "what's their phone number?",
        ])
            ->assertStatus(429)
            ->assertJsonPath('code', 'busy')
            ->assertJsonFragment([
                'message' => 'Nyuki peeked left, then right, and still needs a second. Try again in a moment.',
            ]);
    }

    public function test_chat_matches_partial_case_insensitive_listing_names(): void
    {
        config([
            'services.gemini.api_key' => 'test-gemini-key',
            'services.gemini.model' => 'gemini-2.5-flash',
        ]);

        $owner = User::factory()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 2,
        ]);

        $listing = Listing::query()->create([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'title' => 'Olepangi Farm',
            'slug' => 'olepangi-farm',
            'location' => 'Timau',
            'description' => 'Farm stay with highland views and cottage units.',
            'phone' => '0700000000',
            'hours' => ['mon' => '08:00-18:00'],
            'amenities' => ['WiFi', 'Parking'],
            'image_url' => '/storage/listings/olepangi.jpg',
            'status' => 'published',
            'tier' => 'premium',
            'is_published' => true,
            'claim_status' => 'claimed',
        ]);

        Http::preventStrayRequests();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [[
                    'content' => [
                        'parts' => [[
                            'text' => 'Olepangi Farm is a Timau stay with cottages and highland views.',
                        ]],
                    ],
                ]],
            ], 200),
        ]);

        $this->postJson(route('nyuki.chat'), [
            'message' => 'tell me about OLEPANGI',
        ])
            ->assertOk()
            ->assertJsonPath('citations.0.slug', $listing->slug)
            ->assertJsonPath('citations.0.image', '/storage/listings/olepangi.jpg');

        Http::assertSent(function ($request) {
            $encoded = json_encode($request->data());

            return is_string($encoded)
                && str_contains($encoded, 'Olepangi Farm')
                && str_contains($encoded, '0700000000')
                && str_contains($encoded, 'WiFi');
        });
    }

    public function test_open_now_uses_nairobi_hours_and_includes_the_previous_nights_shift(): void
    {
        $this->travelTo(Carbon::parse('2026-12-04 22:00:00', 'UTC'));
        Http::fake();
        config(['services.gemini.api_key' => '']);

        $overnight = $this->makeListing([
            'hours' => [['day' => 'Friday', 'open' => '22:00', 'close' => '02:00']],
        ]);
        $this->makeListing([
            'title' => 'Closed cafe',
            'slug' => 'closed-cafe',
            'hours' => [['day' => 'Saturday', 'open' => '00:00', 'close' => '05:00', 'closed' => true]],
        ]);
        $this->makeListing([
            'title' => 'Expired hours cafe',
            'slug' => 'expired-hours-cafe',
            'hours' => ['sat' => '00:00-01:00'],
        ]);
        $this->makeListing([
            'title' => 'Holiday closure cafe',
            'slug' => 'holiday-closure-cafe',
            'hours' => [
                ['day' => 'Saturday', 'open' => '00:00', 'close' => '12:00'],
                ['date' => '2026-12-05', 'closed' => true],
            ],
        ]);
        $this->makeListing([
            'title' => 'Other town cafe',
            'slug' => 'other-town-cafe',
            'location' => 'Nanyuki',
            'hours' => ['sat' => '00:00-04:00'],
        ]);

        $this->postJson(route('nyuki.chat'), ['message' => 'Which cafes are open now in Timau?'])
            ->assertOk()
            ->assertJsonPath('lookup', 'open_now')
            ->assertJsonCount(1, 'citations')
            ->assertJsonPath('citations.0.id', $overnight->id)
            ->assertJsonPath('citations.0.schedule', 'Open according to listing until 2:00 am EAT')
            ->assertJsonPath('citations.0.source', 'Nanyuki Now listing')
            ->assertJsonPath('citations.0.listingUpdatedAt', '5 Dec 2026');

        Http::assertNothingSent();
    }

    public function test_open_status_follow_up_does_not_switch_to_unrelated_places(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 09:00:00', 'UTC'));
        $shown = $this->makeListing(['hours' => ['sat' => '08:00-11:00']]);
        $this->makeListing([
            'title' => 'Other Timau cafe',
            'slug' => 'other-timau-cafe',
            'hours' => ['sat' => '08:00-17:00'],
        ]);

        $this->postJson(route('nyuki.chat'), [
            'message' => 'Which of those are open now?',
            'history' => [
                ['role' => 'assistant', 'content' => 'Try Root North Cafe.', 'listing_ids' => [$shown->id]],
            ],
        ])
            ->assertOk()
            ->assertJsonCount(0, 'citations')
            ->assertJsonPath('reply', 'I couldn’t confirm any matching places are open from the hours in the directory.');
    }

    public function test_open_status_finds_a_place_by_its_unambiguous_partial_name(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 17:00:00', 'UTC'));
        $listing = $this->makeListing(['hours' => ['sat' => '08:00 am-09:30 pm']]);

        $this->postJson(route('nyuki.chat'), ['message' => 'Is Root North open right now?'])
            ->assertOk()
            ->assertJsonPath('citations.0.id', $listing->id)
            ->assertJsonPath('reply', 'According to the listed hours, Root North Cafe is due to close at 9:30 pm EAT.');
    }

    public function test_weekend_events_use_the_requested_dates_and_exclude_unavailable_listings(): void
    {
        $this->travelTo(Carbon::parse('2026-12-02 08:00:00', 'UTC'));
        Http::fake();
        config(['services.gemini.api_key' => '']);
        $category = Category::query()->create(['name' => 'Events', 'slug' => 'events']);
        $events = [
            ['Friday Concert', '2026-12-04 17:00:00', null, null],
            ['Saturday Concert', '2026-12-05 09:00:00', null, null],
            ['Sunday Market', '2026-12-06 17:00:00', null, 'rescheduled'],
            ['Cancelled Concert', '2026-12-05 10:00:00', null, 'cancelled'],
            ['Postponed Market', '2026-12-06 10:00:00', null, 'postponed'],
            ['Monday Concert', '2026-12-07 00:00:00', null, null],
            ['Draft Concert', '2026-12-05 11:00:00', null, null],
        ];
        foreach ($events as [$title, $start, $end, $status]) {
            $this->makeListing([
                'title' => $title,
                'slug' => str($title)->slug()->toString(),
                'category_id' => $category->id,
                'start_at' => $start,
                'end_at' => $end,
                'details' => $status !== null ? ['event_status' => $status] : [],
                'is_published' => $title !== 'Draft Concert',
            ]);
        }

        $this->postJson(route('nyuki.chat'), ['message' => 'What’s on this weekend in Timau?'])
            ->assertOk()
            ->assertJsonPath('lookup', 'events')
            ->assertJsonCount(2, 'citations')
            ->assertJsonPath('citations.0.title', 'Saturday Concert')
            ->assertJsonPath('citations.0.schedule', 'Listed start: Sat, 5 Dec · 9:00 am EAT')
            ->assertJsonPath('citations.1.title', 'Sunday Market');

        $this->postJson(route('nyuki.chat'), ['message' => 'Are there any markets this weekend in Timau?'])
            ->assertOk()
            ->assertJsonCount(1, 'citations')
            ->assertJsonPath('citations.0.title', 'Sunday Market');

        $this->travelTo(Carbon::parse('2026-12-05 09:00:00', 'UTC'));
        $this->postJson(route('nyuki.chat'), ['message' => 'Events this weekend in Timau?'])
            ->assertOk()
            ->assertJsonCount(1, 'citations')
            ->assertJsonPath('citations.0.title', 'Sunday Market');

        Http::assertNothingSent();
    }

    public function test_chat_includes_days_and_closures_and_skips_unrelated_citation_cards(): void
    {
        config(['services.gemini.api_key' => 'test-gemini-key']);
        $this->makeListing([
            'hours' => [
                ['day' => 'Friday', 'open' => '10:00', 'close' => '19:00'],
                ['day' => 'Saturday', 'closed' => true],
            ],
        ]);

        Http::preventStrayRequests();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [['text' => 'I couldn’t confirm that detail.']]]]],
            ]),
        ]);

        $this->postJson(route('nyuki.chat'), ['message' => 'What are the hours for Root North Cafe?'])
            ->assertOk()
            ->assertJsonCount(0, 'citations');

        Http::assertSent(function ($request) {
            $context = data_get($request->data(), 'contents.0.parts.0.text', '');

            return str_contains($context, 'Friday: 10:00 to 19:00; Saturday: Closed');
        });
    }
}

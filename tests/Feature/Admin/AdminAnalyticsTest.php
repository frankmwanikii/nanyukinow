<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AdminAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_sees_setup_instructions_when_plausible_is_not_configured(): void
    {
        config([
            'services.plausible.domain' => null,
            'services.plausible.api_key' => null,
        ]);

        $this->actingAsAdmin(User::factory()->create(['is_admin' => true]))
            ->get(route('admin.analytics'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Analytics/Index')
                ->where('analytics.configured', false));
    }

    public function test_admin_can_view_plausible_summary_and_breakdowns(): void
    {
        $this->travelTo('2026-11-30 18:00:00');

        config([
            'services.plausible.domain' => 'nanyukinow.co.ke',
            'services.plausible.api_key' => 'test-key',
        ]);

        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (($request->data()['dimensions'] ?? []) === ['time:day']) {
                return Http::response([
                    'results' => [[
                        'metrics' => [3, 10],
                        'dimensions' => ['2026-11-30'],
                    ]],
                    'meta' => [
                        'time_labels' => ['2026-11-29', '2026-11-30'],
                    ],
                ]);
            }

            return Http::response([
                'results' => [[
                    'metrics' => [10, 12, 100, 25.5, 90],
                    'dimensions' => ['Kenya'],
                ]],
            ]);
        });

        $this->actingAsAdmin(User::factory()->create(['is_admin' => true]))
            ->get(route('admin.analytics'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Analytics/Index')
                ->where('analytics.configured', true)
                ->where('analytics.summary.visitors', 10)
                ->where('analytics.summary.pageviews', 100)
                ->where('analytics.summary.views_per_visit', 8.333333333333334)
                ->where('analytics.summary.visit_duration', 90)
                ->where('analytics.traffic.0.label', '2026-11-29')
                ->where('analytics.traffic.0.visitors', 0)
                ->where('analytics.traffic.1.visitors', 3)
                ->where('analytics.traffic.1.pageviews', 10)
                ->where('analytics.countries.0.label', 'Kenya')
                ->where('analytics.countries.0.visitors', 10));

        Http::assertSent(fn (Request $request): bool => ($request->data()['dimensions'] ?? []) === ['time:day']
            && $request->data()['date_range'] === ['2026-11-01', '2026-11-30']);
    }

    public function test_admin_summary_returns_zero_views_per_visit_without_visits(): void
    {
        config([
            'services.plausible.domain' => 'nanyukinow.co.ke',
            'services.plausible.api_key' => 'test-key',
        ]);

        Http::preventStrayRequests();
        Http::fake(function (Request $request) {
            if (($request->data()['dimensions'] ?? []) === ['time:day']) {
                return Http::response([
                    'results' => [],
                    'meta' => ['time_labels' => []],
                ]);
            }

            return Http::response([
                'results' => [[
                    'metrics' => [0, 0, 0, 0, 0],
                    'dimensions' => ['Kenya'],
                ]],
            ]);
        });

        $this->actingAsAdmin(User::factory()->create(['is_admin' => true]))
            ->get(route('admin.analytics'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Analytics/Index')
                ->where('analytics.summary.views_per_visit', 0));
    }
}

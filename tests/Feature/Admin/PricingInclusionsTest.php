<?php

namespace Tests\Feature\Admin;

use App\Models\PricingPlan;
use App\Models\User;
use App\Support\Membership;
use App\Support\PricingCategoryInclusions;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingInclusionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_category_plans_seed_category_specific_inclusions(): void
    {
        PricingPlan::ensureDefaultsForCategory('eatDrink');

        $free = PricingPlan::query()
            ->where('category_key', 'eatDrink')
            ->where('key', Membership::FREE)
            ->firstOrFail();

        $this->assertSame(
            PricingCategoryInclusions::for('eatDrink', Membership::FREE),
            $free->inclusions,
        );
        $this->assertNotSame(
            PricingCategoryInclusions::legacyGeneric()[Membership::FREE],
            $free->inclusions,
        );
    }

    public function test_admin_can_update_inclusions_and_public_plans_expose_them(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        PricingPlan::ensureDefaults();

        $plan = PricingPlan::query()
            ->where('key', Membership::FREE)
            ->where('category_key', 'eatDrink')
            ->firstOrFail();

        $inclusions = [
            'Custom free perk one',
            'Custom free perk two',
        ];

        $this->actingAsAdmin($admin)
            ->put(route('admin.pricing.update', $plan), [
                'name' => $plan->name,
                'tagline' => $plan->tagline,
                'price_amount' => $plan->price_amount,
                'yearly_price_amount' => $plan->yearly_price_amount,
                'currency' => $plan->currency,
                'billing_period' => $plan->billing_period,
                'price_label' => $plan->price_label,
                'inclusions' => $inclusions,
                'cta_label' => $plan->cta_label,
                'is_highlighted' => false,
                'is_active' => true,
                'sort_order' => $plan->sort_order,
                'listing_limit' => $plan->listing_limit,
            ])
            ->assertRedirect();

        $this->assertSame($inclusions, $plan->fresh()->inclusions);

        $this->get(route('pricing'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Pricing')
                ->where('plansByCategory.eatDrink.0.inclusions', $inclusions));
    }

    public function test_sync_replaces_legacy_generic_inclusions_for_all_categories(): void
    {
        PricingPlan::ensureDefaults();

        PricingPlan::query()->each(function (PricingPlan $plan): void {
            $legacy = PricingCategoryInclusions::legacyGeneric()[$plan->key] ?? null;
            if ($legacy === null) {
                return;
            }

            $plan->forceFill(['inclusions' => $legacy])->save();
        });

        $updated = PricingCategoryInclusions::syncStoredPlans();
        $this->assertGreaterThan(0, $updated);

        PricingPlan::query()->each(function (PricingPlan $plan): void {
            $expected = PricingCategoryInclusions::for(
                (string) $plan->category_key,
                (string) $plan->key,
            );

            $this->assertSame($expected, $plan->fresh()->inclusions);
        });
    }

    public function test_sync_preserves_custom_inclusions(): void
    {
        PricingPlan::ensureDefaults();

        $plan = PricingPlan::query()
            ->where('key', Membership::PREMIUM)
            ->where('category_key', 'stay')
            ->firstOrFail();

        $custom = ['Hand-picked stay perk', 'Another stay perk'];
        $plan->forceFill(['inclusions' => $custom])->save();

        PricingCategoryInclusions::syncStoredPlans();

        $this->assertSame($custom, $plan->fresh()->inclusions);
    }
}

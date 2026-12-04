<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use App\Support\PhoneVerificationCode;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PhoneVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.mobitech.api_key' => 'test-mobitech-key',
            'services.mobitech.sender_name' => 'FULL-CIRCLE',
            'services.mobitech.service_id' => 0,
            'services.mobitech.base_url' => 'https://sms.example.test',
        ]);
    }

    public function test_phone_verification_screen_can_be_rendered(): void
    {
        $user = User::factory()->withoutVerifiedPhone()->create();

        $this->actingAs($user)
            ->get(route('phone.verification.notice'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Auth/VerifyPhone')
                ->where('required', false));
    }

    public function test_auth_props_flag_unverified_phone(): void
    {
        $user = User::factory()->withoutVerifiedPhone()->create();

        $this->actingAs($user)
            ->get(route('account.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('auth.user.phone_verified', false)
                ->where('auth.user.needs_phone_verification', true));
    }

    public function test_auth_props_clear_when_phone_is_verified(): void
    {
        $user = User::factory()->withVerifiedPhone()->create();

        $this->actingAs($user)
            ->get(route('account.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('auth.user.phone_verified', true)
                ->where('auth.user.needs_phone_verification', false));
    }

    public function test_user_can_verify_phone_with_sms_code(): void
    {
        Http::fake([
            'https://sms.example.test/*' => Http::response([
                'status_code' => '1000',
                'status_desc' => 'Success',
            ], 200),
        ]);

        $user = User::factory()->withoutVerifiedPhone()->create();

        $this->actingAs($user)
            ->post(route('phone.verification.send'), ['phone' => '0712345678'])
            ->assertRedirect()
            ->assertSessionHas('status', 'phone-verification-code-sent');

        $code = $this->latestIssuedCode($user);

        $this->actingAs($user)
            ->post(route('phone.verification.confirm'), ['code' => $code])
            ->assertRedirect(route('account.index', absolute: false));

        $user->refresh();

        $this->assertSame('+254712345678', $user->phone);
        $this->assertNotNull($user->phone_verified_at);
        $this->assertTrue($user->hasVerifiedPhone());
    }

    public function test_invalid_code_is_rejected(): void
    {
        Http::fake([
            'https://sms.example.test/*' => Http::response([
                'status_code' => '1000',
                'status_desc' => 'Success',
            ], 200),
        ]);

        $user = User::factory()->withoutVerifiedPhone()->create();

        $this->actingAs($user)
            ->post(route('phone.verification.send'), ['phone' => '0712345678'])
            ->assertRedirect();

        $this->actingAs($user)
            ->from(route('phone.verification.notice'))
            ->post(route('phone.verification.confirm'), ['code' => '000000'])
            ->assertSessionHasErrors('code');

        $this->assertFalse($user->fresh()->hasVerifiedPhone());
    }

    public function test_unverified_users_can_open_listing_create_and_save_drafts(): void
    {
        $user = User::factory()->withoutVerifiedPhone()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $this->actingAs($user)
            ->get(route('account.listings.create'))
            ->assertOk();

        $this->actingAs($user)
            ->postJson(route('account.listings.draft'), [
                'title' => 'Draft cafe',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'tier' => 'free',
            ])
            ->assertOk();

        $this->assertDatabaseHas('listings', [
            'user_id' => $user->id,
            'title' => 'Draft cafe',
            'status' => 'draft',
        ]);
    }

    public function test_unverified_users_cannot_submit_listings_for_review(): void
    {
        $user = User::factory()->withoutVerifiedPhone()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $this->actingAs($user)
            ->post(route('account.listings.store'), [
                'title' => 'Highland Lodge',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'description' => 'Quiet rooms.',
                'tier' => 'free',
            ])
            ->assertRedirect(route('phone.verification.notice'));

        $this->assertDatabaseMissing('listings', [
            'user_id' => $user->id,
            'title' => 'Highland Lodge',
        ]);
    }

    public function test_unverified_users_cannot_submit_a_draft_for_review(): void
    {
        $user = User::factory()->withoutVerifiedPhone()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);
        $listing = Listing::query()->create([
            'user_id' => $user->id,
            'title' => 'Draft lodge',
            'slug' => 'draft-lodge',
            'category_id' => $category->id,
            'location' => 'Nanyuki',
            'description' => 'Quiet rooms.',
            'tier' => 'free',
            'status' => 'draft',
            'claim_status' => 'claimed',
            'is_published' => false,
        ]);

        $this->actingAs($user)
            ->put(route('account.listings.update', $listing), [
                'title' => 'Draft lodge',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'description' => 'Quiet rooms.',
                'tier' => 'free',
            ])
            ->assertRedirect(route('phone.verification.notice'));

        $this->assertSame('draft', $listing->fresh()->status);
    }

    public function test_verified_phone_users_can_submit_listings(): void
    {
        $user = User::factory()->withVerifiedPhone()->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $this->actingAs($user)
            ->post(route('account.listings.store'), [
                'title' => 'Verified Lodge',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'description' => 'Quiet rooms.',
                'tier' => 'free',
            ])
            ->assertRedirect(route('account.listings.index'));

        $this->assertDatabaseHas('listings', [
            'user_id' => $user->id,
            'title' => 'Verified Lodge',
            'status' => 'pending',
        ]);
    }

    public function test_changing_profile_phone_clears_verification_and_blocks_submit(): void
    {
        $user = User::factory()->withVerifiedPhone('+254712345678')->create();
        $category = Category::query()->create([
            'name' => 'Stay',
            'slug' => 'stay',
            'sort_order' => 1,
        ]);

        $this->actingAs($user)
            ->from(route('profile.edit'))
            ->patch(route('profile.update'), [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => '0798765432',
            ])
            ->assertRedirect(route('profile.edit'));

        $user->refresh();

        $this->assertSame('0798765432', $user->phone);
        $this->assertNull($user->phone_verified_at);
        $this->assertFalse($user->hasVerifiedPhone());

        $this->actingAs($user)
            ->get(route('account.listings.create'))
            ->assertOk();

        $this->actingAs($user)
            ->post(route('account.listings.store'), [
                'title' => 'Needs phone again',
                'category_id' => $category->id,
                'location' => 'Nanyuki',
                'description' => 'Quiet rooms.',
                'tier' => 'free',
            ])
            ->assertRedirect(route('phone.verification.notice'));
    }

    public function test_same_phone_can_be_verified_on_another_account(): void
    {
        Http::fake([
            'https://sms.example.test/*' => Http::response([
                'status_code' => '1000',
                'status_desc' => 'Success',
            ], 200),
        ]);

        User::factory()->withVerifiedPhone('+254712345678')->create();
        $other = User::factory()->withoutVerifiedPhone()->create();

        $this->actingAs($other)
            ->post(route('phone.verification.send'), ['phone' => '0712345678'])
            ->assertRedirect()
            ->assertSessionHas('status', 'phone-verification-code-sent');

        $code = $this->latestIssuedCode($other);

        $this->actingAs($other)
            ->post(route('phone.verification.confirm'), ['code' => $code])
            ->assertRedirect(route('account.index', absolute: false));

        $other->refresh();

        $this->assertSame('+254712345678', $other->phone);
        $this->assertTrue($other->hasVerifiedPhone());
    }

    public function test_soft_prompt_can_be_dismissed(): void
    {
        $user = User::factory()->withoutVerifiedPhone()->create();

        $this->actingAs($user)
            ->from(route('account.index'))
            ->post(route('phone.verification.dismiss'))
            ->assertRedirect();

        $this->actingAs($user)
            ->get(route('account.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('auth.user.needs_phone_verification', false)
                ->where('auth.user.phone_verified', false));
    }

    private function latestIssuedCode(User $user): string
    {
        return PhoneVerificationCode::issue($user, '+254712345678');
    }
}

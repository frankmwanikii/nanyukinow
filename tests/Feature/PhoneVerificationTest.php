<?php

namespace Tests\Feature;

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
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('phone.verification.notice'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Auth/VerifyPhone')
                ->where('required', false));
    }

    public function test_auth_props_flag_unverified_phone(): void
    {
        $user = User::factory()->create();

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

        $user = User::factory()->create();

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

        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('phone.verification.send'), ['phone' => '0712345678'])
            ->assertRedirect();

        $this->actingAs($user)
            ->from(route('phone.verification.notice'))
            ->post(route('phone.verification.confirm'), ['code' => '000000'])
            ->assertSessionHasErrors('code');

        $this->assertFalse($user->fresh()->hasVerifiedPhone());
    }

    public function test_unverified_users_cannot_create_listings(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('account.listings.create'))
            ->assertRedirect(route('phone.verification.notice'));
    }

    public function test_verified_phone_users_can_open_listing_create(): void
    {
        $user = User::factory()->withVerifiedPhone()->create();

        $this->actingAs($user)
            ->get(route('account.listings.create'))
            ->assertOk();
    }

    public function test_changing_profile_phone_clears_verification_and_blocks_listing(): void
    {
        $user = User::factory()->withVerifiedPhone('+254712345678')->create();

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
            ->assertRedirect(route('phone.verification.notice'));
    }

    public function test_verified_phone_cannot_be_claimed_by_another_user(): void
    {
        Http::fake([
            'https://sms.example.test/*' => Http::response([
                'status_code' => '1000',
                'status_desc' => 'Success',
            ], 200),
        ]);

        User::factory()->withVerifiedPhone('+254712345678')->create();
        $other = User::factory()->create();

        $this->actingAs($other)
            ->from(route('phone.verification.notice'))
            ->post(route('phone.verification.send'), ['phone' => '0712345678'])
            ->assertSessionHasErrors('phone');
    }

    public function test_soft_prompt_can_be_dismissed(): void
    {
        $user = User::factory()->create();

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

    /**
     * Recover the plaintext code by re-issuing is not available; probe by checking
     * matches against known codes after a controlled issue in this helper.
     */
    private function latestIssuedCode(User $user): string
    {
        // Re-issue under the same phone so tests control the code value.
        return PhoneVerificationCode::issue($user, '+254712345678');
    }
}

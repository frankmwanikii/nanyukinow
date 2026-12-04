<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Recaptcha;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class AdminAuthSessionSeparationTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_login_does_not_replace_admin_session(): void
    {
        $admin = User::factory()->create([
            'email' => 'staff@example.com',
            'password' => 'password',
            'is_admin' => true,
        ]);

        $member = User::factory()->create([
            'email' => 'member@example.com',
            'password' => 'password',
            'is_admin' => false,
        ]);

        $this->post(route('admin.login.store'), [
            'login' => 'staff@example.com',
            'password' => 'password',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs($admin, 'admin');

        $this->post(route('login'), [
            'login' => 'member@example.com',
            'password' => 'password',
            'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
        ])->assertRedirect(route('account.index', absolute: false));

        $this->assertAuthenticatedAs($member, 'web');
        $this->assertAuthenticatedAs($admin, 'admin');

        $this->get(route('admin.dashboard'))->assertOk();
        $this->get(route('account.index'))->assertOk();
    }

    public function test_member_logout_keeps_admin_session(): void
    {
        $admin = User::factory()->create([
            'email' => 'staff@example.com',
            'password' => 'password',
            'is_admin' => true,
        ]);

        $member = User::factory()->create([
            'email' => 'member@example.com',
            'password' => 'password',
            'is_admin' => false,
        ]);

        $this->post(route('admin.login.store'), [
            'login' => 'staff@example.com',
            'password' => 'password',
        ])->assertRedirect(route('admin.dashboard'));

        $this->post(route('login'), [
            'login' => 'member@example.com',
            'password' => 'password',
            'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
        ])->assertRedirect(route('account.index', absolute: false));

        $this->post(route('logout'))->assertRedirect('/');

        $this->assertGuest('web');
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->get(route('admin.dashboard'))->assertOk();
    }

    public function test_admin_logout_keeps_member_session(): void
    {
        $admin = User::factory()->create([
            'email' => 'staff@example.com',
            'password' => 'password',
            'is_admin' => true,
        ]);

        $member = User::factory()->create([
            'email' => 'member@example.com',
            'password' => 'password',
            'is_admin' => false,
        ]);

        $this->post(route('login'), [
            'login' => 'member@example.com',
            'password' => 'password',
            'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
        ])->assertRedirect(route('account.index', absolute: false));

        $this->post(route('admin.login.store'), [
            'login' => 'staff@example.com',
            'password' => 'password',
        ])->assertRedirect(route('admin.dashboard'));

        $this->post(route('admin.logout'))->assertRedirect(route('admin.login'));

        $this->assertGuest('admin');
        $this->assertAuthenticatedAs($member, 'web');
        $this->get(route('account.index'))->assertOk();
    }

    public function test_failed_admin_login_does_not_clear_member_session(): void
    {
        $member = User::factory()->create([
            'email' => 'member@example.com',
            'password' => 'password',
            'is_admin' => false,
        ]);

        $this->post(route('login'), [
            'login' => 'member@example.com',
            'password' => 'password',
            'g-recaptcha-response' => Recaptcha::FALLBACK_TOKEN,
        ])->assertRedirect(route('account.index', absolute: false));

        $this->post(route('admin.login.store'), [
            'login' => 'member@example.com',
            'password' => 'password',
        ])->assertSessionHasErrors('login');

        $this->assertAuthenticatedAs($member, 'web');
        $this->assertGuest('admin');
        $this->assertTrue(Auth::guard('web')->check());
    }
}

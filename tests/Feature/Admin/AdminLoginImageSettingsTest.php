<?php

namespace Tests\Feature\Admin;

use App\Models\SiteSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AdminLoginImageSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_settings_include_admin_login_image(): void
    {
        $admin = $this->adminUser();

        $this->actingAsAdmin($admin)
            ->get(route('admin.settings.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Settings/Index')
                ->where('uploadUrl', route('admin.hero-slider.upload'))
                ->has('groupedSettings.branding')
                ->where('groupedSettings.branding', function ($branding) {
                    $rows = collect($branding);
                    $loginImage = $rows->firstWhere('key', 'admin_login_image');

                    return $loginImage !== null
                        && ($loginImage['type'] ?? null) === 'image'
                        && ($loginImage['value'] ?? null) === '/images/hero/slide-2.webp';
                }));
    }

    public function test_admin_can_save_login_image_and_login_page_uses_it(): void
    {
        $admin = $this->adminUser();
        $image = '/storage/site/hero/custom-login.webp';

        $this->actingAsAdmin($admin)->get(route('admin.settings.index'))->assertOk();

        $this->actingAsAdmin($admin)
            ->put(route('admin.settings.update'), [
                'settings' => [
                    ['key' => 'admin_login_image', 'value' => $image],
                ],
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('site_settings', [
            'key' => 'admin_login_image',
            'value' => $image,
        ]);

        $this->assertSame($image, SiteSetting::getValue('admin_login_image'));

        auth('admin')->logout();

        $this->get(route('admin.login'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Login')
                ->where('loginImage', $image));
    }

    public function test_login_page_falls_back_to_default_image(): void
    {
        $this->get(route('admin.login'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Login')
                ->where('loginImage', '/images/hero/slide-2.webp'));
    }
}

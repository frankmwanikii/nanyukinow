<?php

namespace Tests\Feature\Admin;

use App\Models\SiteSetting;
use App\Models\User;
use App\Support\MobitechSms;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AdminSmsSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_settings_include_mobitech_sms_fields(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)
            ->get(route('admin.settings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Settings/Index')
                ->has('groupedSettings.sms')
                ->where('groupedSettings.sms.0.key', 'mobitech_api_key')
                ->where('groupedSettings.sms.0.type', 'password')
                ->where('groupedSettings.sms.1.key', 'mobitech_sender_name')
                ->where('groupedSettings.sms.2.key', 'mobitech_service_id')
                ->where('groupedSettings.sms.3.key', 'mobitech_base_url')
                ->etc());
    }

    public function test_admin_can_save_mobitech_sms_credentials(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)->get(route('admin.settings.index'))->assertOk();

        $this->actingAsAdmin($admin)
            ->put(route('admin.settings.update'), [
                'settings' => [
                    ['key' => 'mobitech_api_key', 'value' => 'admin-saved-mobitech-key'],
                    ['key' => 'mobitech_sender_name', 'value' => 'FULL-CIRCLE'],
                    ['key' => 'mobitech_service_id', 'value' => '0'],
                    ['key' => 'mobitech_base_url', 'value' => 'https://textapi.example.test'],
                ],
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('site_settings', [
            'key' => 'mobitech_api_key',
            'value' => 'admin-saved-mobitech-key',
        ]);
        $this->assertDatabaseHas('site_settings', [
            'key' => 'mobitech_sender_name',
            'value' => 'FULL-CIRCLE',
        ]);
        $this->assertDatabaseHas('site_settings', [
            'key' => 'mobitech_base_url',
            'value' => 'https://textapi.example.test',
        ]);

        SiteSetting::forgetCache();

        $sms = new MobitechSms;

        $this->assertTrue($sms->isConfigured());
        $this->assertSame('admin-saved-mobitech-key', $sms->apiKey());
        $this->assertSame('FULL-CIRCLE', $sms->senderName());
        $this->assertSame(0, $sms->serviceId());
        $this->assertSame('https://textapi.example.test', $sms->baseUrl());
    }

    public function test_saved_sms_settings_are_used_when_sending(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)->get(route('admin.settings.index'))->assertOk();

        $this->actingAsAdmin($admin)
            ->put(route('admin.settings.update'), [
                'settings' => [
                    ['key' => 'mobitech_api_key', 'value' => 'settings-key-for-send'],
                    ['key' => 'mobitech_sender_name', 'value' => 'FULL-CIRCLE'],
                    ['key' => 'mobitech_service_id', 'value' => '0'],
                    ['key' => 'mobitech_base_url', 'value' => 'https://sms.settings.test'],
                ],
            ])
            ->assertRedirect();

        SiteSetting::forgetCache();

        config([
            'services.mobitech.api_key' => 'env-fallback-key',
            'services.mobitech.sender_name' => 'ENV_SENDER',
            'services.mobitech.base_url' => 'https://sms.env.test',
        ]);

        Http::fake([
            'https://sms.settings.test/*' => Http::response([
                ['status_code' => '1000', 'status_desc' => 'Success'],
            ], 200),
        ]);

        $this->assertTrue((new MobitechSms)->send('+254712345678', 'Hello from settings'));

        Http::assertSent(function ($request) {
            return $request->url() === 'https://sms.settings.test/sms/sendsms'
                && $request->hasHeader('h_api_key', 'settings-key-for-send')
                && $request['sender_name'] === 'FULL-CIRCLE';
        });
    }

    public function test_invalid_stored_base_url_falls_back_to_config(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAsAdmin($admin)->get(route('admin.settings.index'))->assertOk();

        SiteSetting::query()->where('key', 'mobitech_base_url')->update([
            'value' => 'ttps://textapi.mobitechtechnologies.com',
        ]);
        SiteSetting::forgetCache();

        config([
            'services.mobitech.base_url' => 'https://sms.env.test',
        ]);

        $this->assertSame('https://sms.env.test', (new MobitechSms)->baseUrl());
    }
}

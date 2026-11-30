<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CanonicalHostTest extends TestCase
{
    use RefreshDatabase;

    public function test_www_host_redirects_to_apex_and_preserves_url(): void
    {
        config([
            'app.url' => 'https://www.nanyukinow.co.ke',
        ]);

        $this->get('https://www.nanyukinow.co.ke/explore?category=stay&sort=popular')
            ->assertMovedPermanently()
            ->assertRedirect('https://nanyukinow.co.ke/explore?category=stay&sort=popular');
    }

    public function test_apex_host_is_not_redirected(): void
    {
        config([
            'app.url' => 'https://nanyukinow.co.ke',
            'site.preview_gate_enabled' => false,
        ]);

        $this->get('https://nanyukinow.co.ke/')
            ->assertOk();
    }
}

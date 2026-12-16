<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use App\Support\HeroSlides;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HomeHeroSlidesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['site.preview_gate_enabled' => false]);
        SiteSetting::forgetCache();
    }

    public function test_home_includes_default_hero_slides(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertInertia(fn ($page) => $page
                ->component('Home')
                ->has('heroSlides', count(HeroSlides::defaults()))
                ->where('heroSlides.0.image', '/images/hero/slide_1.webp')
                ->where('heroSlides.0.title', 'Nanyuki Now')
                ->where(
                    'heroSlides.1.title',
                    "Discover Nanyuki's wild side",
                ));
    }

    public function test_home_loads_plausible_script_without_domain_configured(): void
    {
        config([
            'services.plausible.domain' => null,
            'services.plausible.script_url' => 'https://plausible.io/js/pa-test.js',
        ]);

        $this->get(route('home'))
            ->assertSee('https://plausible.io/js/pa-test.js', false)
            ->assertSee('window.plausible.init()', false);
    }

    public function test_home_loads_adsense_script(): void
    {
        config([
            'services.adsense.client_id' => 'ca-pub-4761783639679472',
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertSee(
                'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4761783639679472',
                false,
            );
    }

    public function test_home_loads_google_tag_manager(): void
    {
        config([
            'services.gtm.container_id' => 'GTM-5ZTTHCP7',
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertSee(
                'https://www.googletagmanager.com/gtm.js?id=GTM-5ZTTHCP7',
                false,
            )
            ->assertSee("gtag('config', \"GTM-5ZTTHCP7\")", false)
            ->assertSee(
                'https://www.googletagmanager.com/ns.html?id=GTM-5ZTTHCP7',
                false,
            );
    }

    public function test_home_omits_google_tag_manager_when_disabled(): void
    {
        config([
            'services.gtm.container_id' => null,
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertDontSee('googletagmanager.com/gtm.js', false);
    }

    public function test_home_uses_saved_hero_slides(): void
    {
        HeroSlides::save([
            [
                'id' => 'only',
                'image' => '/images/hero/bnb3.webp',
                'title' => 'Saved stay',
                'credit' => 'From admin',
                'alt' => 'Saved stay alt',
            ],
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Home')
                ->has('heroSlides', 1)
                ->where('heroSlides.0.title', 'Saved stay')
                ->where('heroSlides.0.image', '/images/hero/bnb3.webp')
                ->where('heroSlides.0.showOnDesktop', true)
                ->where('heroSlides.0.showOnMobile', true));
    }

    public function test_home_includes_per_slide_device_visibility(): void
    {
        HeroSlides::save([
            [
                'id' => 'desktop-only',
                'image' => '/images/hero/slide-2.webp',
                'title' => 'Desktop plains',
                'showOnDesktop' => true,
                'showOnMobile' => false,
            ],
            [
                'id' => 'mobile-only',
                'image' => '/images/hero/bnb3.webp',
                'title' => 'Mobile stay',
                'showOnDesktop' => false,
                'showOnMobile' => true,
            ],
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Home')
                ->has('heroSlides', 2)
                ->where('heroSlides.0.showOnDesktop', true)
                ->where('heroSlides.0.showOnMobile', false)
                ->where('heroSlides.1.showOnDesktop', false)
                ->where('heroSlides.1.showOnMobile', true));
    }

    public function test_home_rewrites_retired_hero_captions(): void
    {
        HeroSlides::save([
            [
                'id' => 'wildlife',
                'image' => '/images/hero/slide-2.webp',
                'title' => "Discover Nanyuki's wild side",
                'credit' => 'Black rhinos on the Laikipia plains',
                'alt' => 'Black rhinos on the Laikipia plains near Nanyuki',
            ],
            [
                'id' => 'stay',
                'image' => '/images/hero/bnb3.webp',
                'title' => 'Your home away from home',
                'credit' => 'Stone-walled guest stays in town',
                'alt' => 'Warm stone-walled stay interior in Nanyuki',
            ],
            [
                'id' => 'dining',
                'image' => '/images/hero/slide_4.webp',
                'title' => "Nanyuki's finest flavors",
                'credit' => 'Dining with a Mount Kenya view',
                'alt' => 'Dining with a view of Mount Kenya at dusk',
            ],
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Home')
                ->where(
                    'heroSlides.0.credit',
                    'Track the Big Five at Ol Pejeta Conservancy',
                )
                ->where(
                    'heroSlides.1.credit',
                    'Unwind at boutique lodges & eco-stays in Nanyuki',
                )
                ->where(
                    'heroSlides.2.credit',
                    "Savor Nanyuki's top restaurants, cafés & bush breakfasts",
                ));
    }
}

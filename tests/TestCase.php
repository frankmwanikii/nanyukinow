<?php

namespace Tests;

use App\Http\Middleware\EnsureSitePreviewAccess;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Http\Middleware\PreventRequestsDuringMaintenance;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Coming-soon maintenance must not block feature tests.
        $this->withoutMiddleware(PreventRequestsDuringMaintenance::class);
        // Laravel 12 CSRF middleware is active in HTTP tests unless disabled.
        $this->withoutMiddleware(PreventRequestForgery::class);
        // Preview lock would 404 the public site whenever the setting is on.
        $this->withoutMiddleware(EnsureSitePreviewAccess::class);
    }

    /**
     * Authenticate as staff on the dedicated admin guard.
     */
    protected function actingAsAdmin(Authenticatable $user): static
    {
        return $this->actingAs($user, 'admin');
    }

    protected function adminUser(array $attributes = []): User
    {
        return User::factory()->admin()->create($attributes);
    }

    protected function storiesEditorUser(array $attributes = []): User
    {
        return User::factory()->storiesEditor()->create($attributes);
    }
}

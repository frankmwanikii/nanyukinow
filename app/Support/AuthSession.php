<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthSession
{
    /**
     * Log out one session guard without clearing other guards in the same browser session.
     */
    public static function logout(Request $request, string $guard): void
    {
        Auth::guard($guard)->logout();

        Auth::shouldUse((string) config('auth.defaults.guard', 'web'));

        if (self::hasOtherAuthenticatedSessionGuards($guard)) {
            $request->session()->regenerateToken();

            return;
        }

        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    private static function hasOtherAuthenticatedSessionGuards(string $except): bool
    {
        foreach (config('auth.guards', []) as $name => $config) {
            if ($name === $except || ($config['driver'] ?? null) !== 'session') {
                continue;
            }

            if (Auth::guard($name)->check()) {
                return true;
            }
        }

        return false;
    }
}

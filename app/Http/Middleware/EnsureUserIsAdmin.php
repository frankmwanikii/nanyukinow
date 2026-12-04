<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('admin');

        if (! $user || ! $user->canAccessAdmin()) {
            if ($request->expectsJson()) {
                abort(403, 'Unauthorized.');
            }

            return redirect()
                ->route('admin.login')
                ->with('status', 'Please sign in with an admin account.');
        }

        return $next($request);
    }
}

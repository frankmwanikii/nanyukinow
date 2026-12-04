<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsFullAdmin
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('admin');

        if ($user?->isAdmin()) {
            return $next($request);
        }

        if ($user?->isStoriesEditor() && $request->isMethodSafe()) {
            return redirect()->route('admin.stories.index');
        }

        abort(403, 'Unauthorized.');
    }
}

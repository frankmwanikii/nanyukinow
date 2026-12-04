<?php

namespace App\Http\Middleware;

use App\Support\AdminArea;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class SetAuthGuardForArea
{
    /**
     * Use the admin session guard inside the staff console, and web elsewhere.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        Auth::shouldUse(AdminArea::requestIsAdmin($request) ? 'admin' : 'web');

        return $next($request);
    }
}

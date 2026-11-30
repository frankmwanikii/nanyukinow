<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RedirectWwwToCanonicalHost
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $appUrl = (string) config('app.url');
        $canonicalHost = parse_url($appUrl, PHP_URL_HOST);

        if (! is_string($canonicalHost) || $canonicalHost === '') {
            return $next($request);
        }

        $canonicalHost = strtolower($canonicalHost);
        if (str_starts_with($canonicalHost, 'www.')) {
            $canonicalHost = substr($canonicalHost, 4);
        }

        if (strtolower($request->getHost()) !== 'www.'.$canonicalHost) {
            return $next($request);
        }

        $scheme = parse_url($appUrl, PHP_URL_SCHEME) ?: 'https';
        $port = parse_url($appUrl, PHP_URL_PORT);
        $authority = $canonicalHost.($port ? ':'.$port : '');

        return redirect()->to(
            $scheme.'://'.$authority.$request->getRequestUri(),
            301,
        );
    }
}

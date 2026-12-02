<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePhoneIsVerified
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->hasVerifiedPhone()) {
            return $next($request);
        }

        $request->session()->flash('phone_verification_required', true);
        $request->session()->flash(
            'error',
            'Verify your mobile number before you list on Nanyuki Now.',
        );

        if ($request->isMethod('GET')) {
            return redirect()->guest(route('phone.verification.notice'));
        }

        if (! $request->session()->has('url.intended')) {
            $request->session()->put(
                'url.intended',
                route('account.listings.create', absolute: false),
            );
        }

        return redirect()->route('phone.verification.notice');
    }
}

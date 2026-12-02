<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\MobitechSms;
use App\Support\PhoneVerificationCode;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PhoneVerificationController extends Controller
{
    public function notice(Request $request): RedirectResponse|Response
    {
        $user = $request->user();

        if ($user->hasVerifiedPhone()) {
            return redirect()->intended(route('account.index', absolute: false));
        }

        return Inertia::render('Auth/VerifyPhone', [
            'status' => session('status'),
            'required' => (bool) session('phone_verification_required', false),
            'phone' => PhoneVerificationCode::pendingPhone($user) ?: $user->phone,
        ]);
    }

    public function send(Request $request, MobitechSms $sms): RedirectResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedPhone() && ! $request->boolean('change')) {
            return redirect()->intended(route('account.index', absolute: false));
        }

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:40'],
        ], [
            'phone.required' => 'Enter a Kenyan mobile number.',
        ]);

        $phone = MobitechSms::normalizePhone($validated['phone']);

        if ($phone === null) {
            throw ValidationException::withMessages([
                'phone' => 'Use a valid Kenyan mobile number, for example 07XX XXX XXX.',
            ]);
        }

        if ($this->phoneTakenByAnotherVerifiedUser($user, $phone)) {
            throw ValidationException::withMessages([
                'phone' => 'That mobile number is already verified on another account.',
            ]);
        }

        if (! $sms->isConfigured()) {
            throw ValidationException::withMessages([
                'phone' => 'SMS verification is temporarily unavailable. Try again shortly.',
            ]);
        }

        $code = PhoneVerificationCode::issue($user, $phone);
        $sent = $sms->send(
            $phone,
            'Your Nanyuki Now code is '.$code.'. Expires in '.PhoneVerificationCode::TTL_MINUTES.' minutes.',
        );

        if (! $sent) {
            PhoneVerificationCode::forget($user);

            throw ValidationException::withMessages([
                'phone' => $sms->lastError() ?: 'Could not send the verification SMS. Try again.',
            ]);
        }

        $request->session()->flash('phone_verification_required', $request->boolean('required') || session('phone_verification_required'));

        return back()->with('status', 'phone-verification-code-sent');
    }

    public function confirm(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedPhone() && PhoneVerificationCode::pendingPhone($user) === null) {
            return redirect()->intended(route('account.index', absolute: false));
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:12'],
        ], [
            'code.required' => 'Enter the 6-digit code from your SMS.',
        ]);

        if (! PhoneVerificationCode::matches($user, $validated['code'])) {
            throw ValidationException::withMessages([
                'code' => 'That code is invalid or has expired. Request a new one and try again.',
            ]);
        }

        $phone = PhoneVerificationCode::pendingPhone($user);

        if ($phone === null) {
            throw ValidationException::withMessages([
                'code' => 'That code is invalid or has expired. Request a new one and try again.',
            ]);
        }

        if ($this->phoneTakenByAnotherVerifiedUser($user, $phone)) {
            PhoneVerificationCode::forget($user);

            throw ValidationException::withMessages([
                'code' => 'That mobile number is already verified on another account.',
            ]);
        }

        $user->forceFill([
            'phone' => $phone,
            'phone_verified_at' => now(),
        ])->save();

        PhoneVerificationCode::forget($user);
        $request->session()->forget('phone_verification_dismissed');

        return redirect()
            ->intended(route('account.index', absolute: false))
            ->with('success', 'Your mobile number is verified.');
    }

    public function dismiss(Request $request): RedirectResponse
    {
        $request->session()->put('phone_verification_dismissed', true);

        return back();
    }

    private function phoneTakenByAnotherVerifiedUser(User $user, string $phone): bool
    {
        return User::query()
            ->where('phone', $phone)
            ->whereNotNull('phone_verified_at')
            ->whereKeyNot($user->id)
            ->exists();
    }
}

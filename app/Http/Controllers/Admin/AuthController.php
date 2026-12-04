<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Models\User;
use App\Support\AdminArea;
use App\Support\AuthSession;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function create(): Response|RedirectResponse
    {
        $user = Auth::guard('admin')->user();

        if (Auth::guard('admin')->check() && $user?->canAccessAdmin()) {
            return redirect()->to($this->homeUrl($user));
        }

        return Inertia::render('Admin/Login', [
            'status' => session('status'),
            'loginImage' => $this->loginImage(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
            'remember' => ['boolean'],
        ]);

        $login = $credentials['login'];
        $field = filter_var($login, FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        if (! Auth::guard('admin')->attempt(
            [$field => $login, 'password' => $credentials['password']],
            $request->boolean('remember'),
        )) {
            throw ValidationException::withMessages([
                'login' => 'These credentials do not match our records.',
            ]);
        }

        $user = Auth::guard('admin')->user();

        if (! $user?->canAccessAdmin()) {
            Auth::guard('admin')->logout();

            throw ValidationException::withMessages([
                'login' => 'This account does not have admin access.',
            ]);
        }

        $previewKey = (string) config('site.preview_session_key');
        $previewUnlocked = $request->session()->get($previewKey) === true;
        $intended = $request->session()->pull('url.intended');

        $request->session()->regenerate();

        if ($previewUnlocked) {
            $request->session()->put($previewKey, true);
        }

        // Only honor intended URLs inside admin; public intended URLs can strand
        // staff behind the preview gate after a session rotate.
        if (is_string($intended) && $intended !== '') {
            $path = parse_url($intended, PHP_URL_PATH) ?: '';
            if (str_starts_with($path, AdminArea::uriPrefix())) {
                return redirect()->to($intended);
            }
        }

        return redirect()->to($this->homeUrl($user));
    }

    public function destroy(Request $request): RedirectResponse
    {
        AuthSession::logout($request, 'admin');

        return redirect()->route('admin.login');
    }

    private function homeUrl(User $user): string
    {
        if ($user->isStoriesEditor() && ! $user->isAdmin()) {
            return route('admin.stories.index');
        }

        return route('admin.dashboard');
    }

    private function loginImage(): string
    {
        $default = '/images/hero/slide-2.webp';
        $value = trim((string) SiteSetting::getValue('admin_login_image', $default));

        return $value !== '' ? $value : $default;
    }
}

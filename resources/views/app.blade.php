<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        @php
            $onAdmin = \App\Support\AdminArea::requestIsAdmin(request());
            $gtmContainerId = config('services.gtm.container_id');
        @endphp
        @if (! $onAdmin && filled($gtmContainerId))
            {{-- Google Tag Manager --}}
            <script async src="https://www.googletagmanager.com/gtm.js?id={{ $gtmContainerId }}"></script>
            <script>
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', @json($gtmContainerId));
            </script>
        @endif
        {{-- Must run before paint so mobile refresh does not restore mid-page. --}}
        <script>
            (function () {
                try {
                    if ('scrollRestoration' in history) {
                        history.scrollRestoration = 'manual';
                    }
                } catch (e) {}
                if (!location.hash) {
                    window.scrollTo(0, 0);
                }
            })();
        </script>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
        @isset($socialMeta)
            <meta name="description" content="{{ $socialMeta['description'] }}">
            <meta property="og:title" content="{{ $socialMeta['title'] }}">
            <meta property="og:description" content="{{ $socialMeta['description'] }}">
            <meta property="og:image" content="{{ $socialMeta['image'] }}">
            <meta property="og:image:secure_url" content="{{ $socialMeta['image'] }}">
            <meta property="og:url" content="{{ $socialMeta['url'] }}">
            <meta property="og:type" content="website">
            <meta property="og:site_name" content="{{ $socialMeta['site_name'] }}">
            <meta name="twitter:card" content="summary_large_image">
            <meta name="twitter:title" content="{{ $socialMeta['title'] }}">
            <meta name="twitter:description" content="{{ $socialMeta['description'] }}">
            <meta name="twitter:image" content="{{ $socialMeta['image'] }}">
        @else
            <meta name="description" content="Nanyuki Now: discover where to eat, stay, and explore in Nanyuki. Your city, right now.">
        @endisset

        <title inertia>{{ config('app.name', 'Nanyuki Now') }}</title>

        <link rel="icon" href="/favicon.ico?v=4" sizes="any">
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=4">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=4">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=4">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=4">

        <link rel="preconnect" href="https://fonts.bunny.net" crossorigin>
        <link href="https://fonts.bunny.net/css?family=dm-sans:400,500,600,700&display=swap" rel="stylesheet" />

        @if (! $onAdmin && filled(config('services.plausible.script_url')))
            <script async src="{{ config('services.plausible.script_url') }}"></script>
            <script>
                window.plausible = window.plausible || function () {
                    (window.plausible.q = window.plausible.q || []).push(arguments);
                };
                window.plausible.init = window.plausible.init || function (options) {
                    window.plausible.o = options || {};
                };
                window.plausible.init();
            </script>
        @endif
        @if (! $onAdmin && filled(config('services.adsense.client_id')))
            <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={{ config('services.adsense.client_id') }}" crossorigin="anonymous"></script>
        @endif
        {{-- Public pages omit admin.* so ADMIN_PATH is not leaked in HTML. --}}
        @routes($onAdmin ? null : 'guest')
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
        <style>
            html, body { margin: 0; background: #ebe4d6; color: #1c1712; }
            #app { min-height: 100svh; }
            .nn-firstpaint {
                min-height: 100svh;
                background: #ebe4d6;
            }
            .nn-firstpaint__bar {
                height: 4.25rem;
                background: #4f5a3e;
            }
            .nn-firstpaint__hero {
                height: min(62svh, 34rem);
                background: linear-gradient(180deg, #4f5a3e 0%, #2f3528 55%, #1c1712 100%);
            }
            .nn-firstpaint__body {
                max-width: 1400px;
                margin: 0 auto;
                padding: 1.5rem 1rem 2rem;
            }
            .nn-firstpaint__line {
                height: 0.85rem;
                border-radius: 2px;
                background: rgba(22, 25, 17, 0.1);
                margin-bottom: 0.65rem;
            }
            .nn-firstpaint__grid {
                display: grid;
                gap: 1rem;
                margin-top: 1.25rem;
            }
            .nn-firstpaint__card {
                aspect-ratio: 4 / 3;
                background: rgba(22, 25, 17, 0.08);
                animation: nn-pulse 1.2s ease-in-out infinite;
            }
            @keyframes nn-pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.55; }
            }
            @media (min-width: 640px) {
                .nn-firstpaint__bar { height: 4.75rem; }
                .nn-firstpaint__body { padding: 2rem 1.5rem; }
                .nn-firstpaint__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            }
            @media (min-width: 1024px) {
                .nn-firstpaint__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            }
            @media (prefers-reduced-motion: reduce) {
                .nn-firstpaint__card { animation: none; }
            }
        </style>
    </head>
    <body class="font-sans antialiased">
        @if (! $onAdmin && filled($gtmContainerId))
            {{-- Google Tag Manager (noscript) --}}
            <noscript>
                <iframe
                    src="https://www.googletagmanager.com/ns.html?id={{ $gtmContainerId }}"
                    height="0"
                    width="0"
                    style="display:none;visibility:hidden"
                    title="Google Tag Manager"
                ></iframe>
            </noscript>
        @endif
        @inertia
        <script>
            (function () {
                var root = document.getElementById('app');
                if (!root || root.childElementCount) return;
                var shell = document.createElement('div');
                shell.className = 'nn-firstpaint';
                shell.setAttribute('aria-hidden', 'true');
                shell.innerHTML =
                    '<div class="nn-firstpaint__bar"></div>' +
                    '<div class="nn-firstpaint__hero"></div>' +
                    '<div class="nn-firstpaint__body">' +
                    '<div class="nn-firstpaint__line" style="width:42%"></div>' +
                    '<div class="nn-firstpaint__line" style="width:28%"></div>' +
                    '<div class="nn-firstpaint__grid">' +
                    '<div class="nn-firstpaint__card"></div>' +
                    '<div class="nn-firstpaint__card"></div>' +
                    '<div class="nn-firstpaint__card"></div>' +
                    '</div></div>';
                root.appendChild(shell);
            })();
        </script>
    </body>
</html>

import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import PageLoadingSpinner from '@/Components/site/PageLoadingSpinner';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// Mobile hard-refresh often restores mid-page into sticky full-viewport bands.
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
}

createInertiaApp({
    title: (title) =>
        !title || title === appName ? appName : `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        if (typeof window !== 'undefined' && !window.location.hash) {
            window.scrollTo(0, 0);
        }

        createRoot(el).render(
            <>
                <App {...props} />
                <PageLoadingSpinner />
            </>,
        );
    },
    progress: {
        color: '#f2b82e',
        delay: 80,
        includeCSS: false,
        showSpinner: false,
    },
});

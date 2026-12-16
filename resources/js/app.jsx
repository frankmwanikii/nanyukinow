import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import PageLoadingSpinner from '@/Components/site/PageLoadingSpinner';
import MerchCartDrawer from '@/Components/site/MerchCartDrawer';
import { MerchCartProvider } from '@/hooks/useMerchCart';
import { initAnalytics } from '@/lib/analytics';
import { pinScrollTopOnLoad } from '@/lib/scrollTop';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

pinScrollTopOnLoad();
initAnalytics();

createInertiaApp({
    title: (title) =>
        !title || title === appName ? appName : `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        createRoot(el).render(
            <MerchCartProvider>
                <App {...props} />
                <MerchCartDrawer />
                <PageLoadingSpinner />
            </MerchCartProvider>,
        );
    },
    progress: {
        color: '#f2b82e',
        delay: 80,
        includeCSS: false,
        showSpinner: false,
    },
});

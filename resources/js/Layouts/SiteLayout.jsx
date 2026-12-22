import { Head } from '@inertiajs/react';
import { lazy, Suspense } from 'react';
import Navbar from '@/Components/site/Navbar';
import Footer from '@/Components/site/Footer';
import LocationSoftAsk from '@/Components/site/LocationSoftAsk';
import SoftPageEnter from '@/Components/site/SoftPageEnter';
import SuccessToastHost from '@/Components/site/SuccessToast';
import {
    absoluteUrl,
    SITE_SHARE_LOGO,
} from '@/utils/shareMeta';

const MobileBottomNav = lazy(
    () => import('@/Components/site/MobileBottomNav'),
);
const NyukiDesktopWidget = lazy(
    () => import('@/Components/site/NyukiDesktopWidget'),
);

export default function SiteLayout({
    title,
    description,
    image,
    url,
    children,
    hideFooter = false,
    hideNav = false,
    hideBottomNav = false,
    hideNyukiWidget = false,
    compactNav = false,
    solidNav = false,
    /** Explore-style map shell: fixed viewport, no page scroll */
    lockViewport = false,
    shellClassName = 'bg-earth-sand text-earth-dusk',
}) {
    const padForBottomNav = !hideBottomNav && !lockViewport;
    const metaDescription =
        typeof description === 'string' && description.trim() !== ''
            ? description.trim()
            : null;
    const shareImage =
        absoluteUrl(image) || absoluteUrl(SITE_SHARE_LOGO);
    const shareUrl =
        absoluteUrl(url) ||
        (typeof window !== 'undefined' ? window.location.href : null);

    return (
        <>
            <Head title={title}>
                {metaDescription ? (
                    <meta
                        head-key="description"
                        name="description"
                        content={metaDescription}
                    />
                ) : null}
                {title ? (
                    <meta
                        head-key="og:title"
                        property="og:title"
                        content={title}
                    />
                ) : null}
                {metaDescription ? (
                    <meta
                        head-key="og:description"
                        property="og:description"
                        content={metaDescription}
                    />
                ) : null}
                <meta head-key="og:type" property="og:type" content="website" />
                <meta
                    head-key="og:site_name"
                    property="og:site_name"
                    content="Nanyuki Now"
                />
                {shareUrl ? (
                    <meta
                        head-key="og:url"
                        property="og:url"
                        content={shareUrl}
                    />
                ) : null}
                {shareImage ? (
                    <meta
                        head-key="og:image"
                        property="og:image"
                        content={shareImage}
                    />
                ) : null}
                <meta
                    head-key="twitter:card"
                    name="twitter:card"
                    content="summary_large_image"
                />
                {title ? (
                    <meta
                        head-key="twitter:title"
                        name="twitter:title"
                        content={title}
                    />
                ) : null}
                {metaDescription ? (
                    <meta
                        head-key="twitter:description"
                        name="twitter:description"
                        content={metaDescription}
                    />
                ) : null}
                {shareImage ? (
                    <meta
                        head-key="twitter:image"
                        name="twitter:image"
                        content={shareImage}
                    />
                ) : null}
            </Head>
            <div
                className={`font-sans antialiased ${shellClassName} ${
                    lockViewport
                        ? // Avoid overflow-x-clip here: it breaks position:sticky inside Explore.
                          'h-svh overflow-hidden'
                        : padForBottomNav
                          ? hideFooter
                            ? 'min-h-svh overflow-x-clip pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0'
                            : 'min-h-screen overflow-x-clip pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0'
                          : hideFooter
                            ? 'min-h-svh overflow-x-clip'
                            : 'min-h-screen overflow-x-clip'
                }`}
            >
                {hideNav ? null : (
                    <Navbar compact={compactNav} solid={solidNav} />
                )}
                <main>
                    <SoftPageEnter>{children}</SoftPageEnter>
                </main>
                {hideFooter ? null : <Footer />}
            </div>
            {hideBottomNav ? null : (
                <Suspense fallback={null}>
                    <MobileBottomNav />
                </Suspense>
            )}
            {hideNyukiWidget ? null : (
                <Suspense fallback={null}>
                    <NyukiDesktopWidget />
                </Suspense>
            )}
            <LocationSoftAsk />
            <SuccessToastHost />
        </>
    );
}

import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';

/**
 * Light Inertia visit preloader: mustard circle spinner over a soft scrim.
 * Spinner asset: IconScout free “Spinner Gap” (Phosphor), local SVG.
 */
export default function PageLoadingSpinner() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let timeoutId = null;

        const show = () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => setVisible(true), 80);
        };

        const hide = () => {
            clearTimeout(timeoutId);
            timeoutId = null;
            setVisible(false);
        };

        const offStart = router.on('start', (event) => {
            if (event.detail?.visit?.showProgress === false) {
                return;
            }
            show();
        });

        const offFinish = router.on('finish', hide);
        const offCancel = router.on('cancel', hide);

        return () => {
            clearTimeout(timeoutId);
            offStart();
            offFinish();
            offCancel();
        };
    }, []);

    if (!visible) {
        return null;
    }

    return (
        <div
            className="nn-page-preloader fixed inset-0 z-[1100] flex items-center justify-center bg-earth-dusk/55 backdrop-blur-[2px]"
            role="status"
            aria-live="polite"
            aria-label="Loading"
            aria-busy="true"
        >
            <img
                src="/images/icons/spinner-gap.svg"
                alt=""
                width={48}
                height={48}
                decoding="async"
                className="nn-page-preloader__spin h-12 w-12"
            />
            <span className="sr-only">Loading</span>
        </div>
    );
}

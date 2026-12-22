import { useEffect, useState } from 'react';
import { PinMark } from '@/Components/site/Mark';
import {
    acceptLocationSoftAsk,
    dismissLocationSoftAsk,
    useUserCoords,
} from '@/hooks/useUserCoords';

/**
 * Branded pre-permission panel. The browser location dialog cannot be styled;
 * this soft ask explains why we need location, then opens the system prompt.
 */
export default function LocationSoftAsk() {
    const { softAskOpen, status } = useUserCoords();
    const [busy, setBusy] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!softAskOpen) {
            setVisible(false);
            return undefined;
        }
        // Brief delay so the page paints before the panel appears.
        const id = window.setTimeout(() => setVisible(true), 600);
        return () => window.clearTimeout(id);
    }, [softAskOpen]);

    if (!visible || !softAskOpen) {
        return null;
    }

    const onAllow = async () => {
        if (busy) {
            return;
        }
        setBusy(true);
        try {
            await acceptLocationSoftAsk();
        } catch {
            // Denied or failed: panel closes via store status.
        } finally {
            setBusy(false);
        }
    };

    const onSkip = () => {
        dismissLocationSoftAsk();
    };

    return (
        <div
            className="fixed inset-x-0 bottom-0 z-[1200] flex justify-center p-3 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:inset-auto sm:bottom-6 sm:right-6 sm:p-0 sm:pb-0 lg:bottom-8 lg:right-8"
            role="dialog"
            aria-modal="false"
            aria-labelledby="nn-location-soft-ask-title"
            aria-describedby="nn-location-soft-ask-body"
        >
            <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-olive-900/10 bg-white shadow-lift sm:w-[22rem]">
                <div className="bg-olive-800 px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mustard text-olive-950">
                            <PinMark className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-mustard">
                                Nanyuki Now
                            </p>
                            <h2
                                id="nn-location-soft-ask-title"
                                className="font-display text-lg font-semibold tracking-tight text-white"
                            >
                                Show distance on cards?
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
                    <p
                        id="nn-location-soft-ask-body"
                        className="text-[15px] leading-relaxed text-earth-dusk/80"
                    >
                        Allow location once and we will show how far each place
                        is from you, like{' '}
                        <span className="font-semibold text-earth-dusk">
                            12 km away
                        </span>
                        . Your position stays on this device.
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row-reverse">
                        <button
                            type="button"
                            onClick={onAllow}
                            disabled={busy || status === 'loading'}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-mustard px-4 text-[15px] font-semibold text-olive-950 transition hover:bg-mustard-soft disabled:opacity-60"
                        >
                            {busy || status === 'loading'
                                ? 'Waiting…'
                                : 'Use my location'}
                        </button>
                        <button
                            type="button"
                            onClick={onSkip}
                            disabled={busy}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-olive-900/15 bg-white px-4 text-[15px] font-semibold text-olive-800 transition hover:border-olive-900/30 hover:bg-olive-50 disabled:opacity-60"
                        >
                            Not now
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

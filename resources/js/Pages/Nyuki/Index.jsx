import { BackMark } from '@/Components/site/Mark';
import NyukiChatIdentity from '@/Components/site/NyukiChatIdentity';
import NyukiComposer from '@/Components/site/NyukiComposer';
import NyukiConversation from '@/Components/site/NyukiConversation';
import useNyukiChat from '@/hooks/useNyukiChat';
import SiteLayout from '@/Layouts/SiteLayout';
import { Head, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

function readVisualViewport() {
    if (typeof window === 'undefined') {
        return { height: null, offsetTop: 0 };
    }

    const vv = window.visualViewport;
    if (vv) {
        return {
            height: Math.round(vv.height),
            offsetTop: Math.round(vv.offsetTop),
        };
    }

    return {
        height: window.innerHeight,
        offsetTop: 0,
    };
}

export default function Index({ prompts = [] }) {
    const { messages, draft, setDraft, busy, ask } = useNyukiChat();
    const [viewport, setViewport] = useState(() => readVisualViewport());
    const inputRef = useRef(null);
    const focusScrollTimers = useRef([]);

    const clearFocusScrollTimers = () => {
        focusScrollTimers.current.forEach((id) => window.clearTimeout(id));
        focusScrollTimers.current = [];
    };

    /** Keep the composer above the keyboard while it animates open. */
    const pinAboveKeyboard = () => {
        clearFocusScrollTimers();
        setViewport(readVisualViewport());

        [50, 150, 300, 450, 650].forEach((ms) => {
            const id = window.setTimeout(() => {
                setViewport(readVisualViewport());
            }, ms);
            focusScrollTimers.current.push(id);
        });
    };

    useEffect(() => {
        const update = () => setViewport(readVisualViewport());

        update();
        window.visualViewport?.addEventListener('resize', update);
        window.visualViewport?.addEventListener('scroll', update);
        window.addEventListener('resize', update);

        return () => {
            window.visualViewport?.removeEventListener('resize', update);
            window.visualViewport?.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
            clearFocusScrollTimers();
        };
    }, []);

    const goBack = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            window.history.back();
            return;
        }
        router.visit(route('home'));
    };

    const keyboardOpen =
        typeof window !== 'undefined' &&
        viewport.height != null &&
        viewport.height < window.innerHeight * 0.85;

    return (
        <SiteLayout
            title="Nyuki AI"
            hideFooter
            hideNav
            hideBottomNav
            hideNyukiWidget
            lockViewport
            shellClassName="bg-[#f8f7f2] text-earth-dusk"
        >
            <Head title="Nyuki AI" />

            <div
                className="fixed inset-x-0 z-[1200] flex flex-col overflow-hidden bg-[#f8f7f2]"
                style={{
                    top: viewport.offsetTop,
                    height: viewport.height
                        ? `${viewport.height}px`
                        : '100dvh',
                }}
            >
                <header className="shrink-0 border-b border-olive-200/70 bg-white px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:px-6">
                    <div className="mx-auto flex max-w-[52rem] items-center gap-2 sm:gap-4">
                        <button
                            type="button"
                            onClick={goBack}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-olive-700 transition hover:bg-olive-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-olive-600"
                            aria-label="Back"
                        >
                            <BackMark className="h-5 w-5" />
                        </button>
                        <NyukiChatIdentity />
                    </div>
                </header>

                <NyukiConversation messages={messages} prompts={prompts} onAsk={ask} busy={busy} />

                <div
                    className={`shrink-0 border-t border-olive-200/60 bg-[#f8f7f2] px-3 pt-2.5 sm:px-8 ${
                        keyboardOpen
                            ? 'pb-2'
                            : 'pb-[max(0.75rem,env(safe-area-inset-bottom))]'
                    }`}
                >
                    <NyukiComposer
                        inputRef={inputRef}
                        draft={draft}
                        setDraft={setDraft}
                        busy={busy}
                        onSend={ask}
                        onFocus={pinAboveKeyboard}
                    />
                </div>
            </div>
        </SiteLayout>
    );
}

import { CloseMark, NyukiMark } from '@/Components/site/Mark';
import NyukiChatIdentity from '@/Components/site/NyukiChatIdentity';
import NyukiComposer from '@/Components/site/NyukiComposer';
import NyukiConversation from '@/Components/site/NyukiConversation';
import useNyukiChat from '@/hooks/useNyukiChat';
import { usePage } from '@inertiajs/react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const PROMPTS = [
    'What’s open now in Nanyuki?',
    'Quiet places to stay this weekend',
    "What’s on this weekend?",
    'Tell me about a listing I saved',
];

/**
 * Desktop / laptop Nyuki AI: Intercom-style bottom-right launcher + panel.
 * Hidden below lg (phones use MobileBottomNav → full /nyuki page).
 */
export default function NyukiDesktopWidget() {
    const page = usePage();
    const path =
        typeof page?.url === 'string' ? page.url.split('?')[0] : '/';
    const onNyukiPage = path.startsWith('/nyuki');

    const { messages, draft, setDraft, busy, ask } = useNyukiChat();
    const [open, setOpen] = useState(false);
    const [teaserVisible, setTeaserVisible] = useState(true);

    const panelId = useId();
    const launcherRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        setTeaserVisible(false);
        const focusTimer = window.setTimeout(() => {
            inputRef.current?.focus();
        }, 40);

        const onKey = (e) => {
            if (e.key === 'Escape' && !document.querySelector('[data-nyuki-report]')) {
                e.preventDefault();
                setOpen(false);
                launcherRef.current?.focus();
            }
        };
        document.addEventListener('keydown', onKey);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    if (onNyukiPage || typeof document === 'undefined') {
        return null;
    }

    const toggle = () => {
        setOpen((prev) => {
            const next = !prev;
            if (!next) {
                window.setTimeout(() => launcherRef.current?.focus(), 0);
            }
            return next;
        });
    };

    const widget = (
        <div
            className="pointer-events-none fixed bottom-20 right-6 z-[1150] hidden flex-col items-end gap-3 lg:flex"
            data-nyuki-desktop-widget
        >
            {open ? (
                <div
                    id={panelId}
                    role="dialog"
                    aria-label="Nyuki AI"
                    className="pointer-events-auto flex h-[min(42rem,calc(100dvh-10rem))] w-[26rem] flex-col overflow-hidden rounded-[1.75rem] border border-olive-200/90 bg-[#f8f7f2] shadow-lift animate-[nn-nyuki-panel_280ms_cubic-bezier(0.22,1,0.36,1)]"
                >
                    <header className="flex shrink-0 items-center gap-3 border-b border-olive-200/70 bg-white px-4 py-3">
                        <NyukiChatIdentity />
                        <button
                            type="button"
                            onClick={toggle}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-olive-700 transition hover:bg-olive-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-olive-600"
                            aria-label="Close Nyuki AI"
                        >
                            <CloseMark className="h-5 w-5" />
                        </button>
                    </header>

                    <NyukiConversation messages={messages} prompts={PROMPTS} onAsk={ask} busy={busy} compact />

                    <div className="shrink-0 border-t border-olive-200/60 px-3 py-3">
                        <NyukiComposer inputRef={inputRef} draft={draft} setDraft={setDraft} busy={busy} onSend={ask} />
                    </div>
                </div>
            ) : null}

            <div className="pointer-events-auto flex items-center gap-2.5">
                {!open && teaserVisible ? (
                    <button
                        type="button"
                        onClick={toggle}
                        className="max-w-[12rem] rounded-full border border-olive-900/10 bg-white px-3.5 py-2 text-left text-sm font-medium text-olive-900 shadow-lift transition hover:border-olive-900/20"
                    >
                        Ask Nyuki
                    </button>
                ) : null}

                <button
                    ref={launcherRef}
                    type="button"
                    onClick={toggle}
                    aria-label={open ? 'Close Nyuki AI' : 'Ask Nyuki AI'}
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    className={`inline-flex h-14 w-14 items-center justify-center rounded-full shadow-lift transition focus:outline-none focus-visible:ring-2 focus-visible:ring-mustard focus-visible:ring-offset-2 ${
                        open
                            ? 'bg-olive-900 text-white hover:bg-olive-800'
                            : 'bg-mustard text-earth-dusk hover:bg-olive-900 hover:text-white'
                    }`}
                >
                    {open ? (
                        <CloseMark className="h-5 w-5" />
                    ) : (
                        <NyukiMark className="h-8 w-8" />
                    )}
                </button>
            </div>
        </div>
    );

    return createPortal(widget, document.body);
}

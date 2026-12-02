import { SendArrowMark } from '@/Components/site/Mark';
import { useId } from 'react';

export default function NyukiComposer({ inputRef, draft, setDraft, busy, onSend, onFocus }) {
    const inputId = useId();
    const canSend = Boolean(draft.trim()) && !busy;

    return (
        <div className="mx-auto max-w-[46rem]">
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    if (canSend) {
                        onSend(draft);
                    }
                }}
                className="flex items-end gap-2 rounded-[1.25rem] border border-olive-200 bg-white p-1.5 shadow-soft transition focus-within:border-olive-500"
            >
                <label htmlFor={inputId} className="sr-only">Message Nyuki</label>
                <div className="grid min-w-0 flex-1">
                    <div
                        aria-hidden="true"
                        className="invisible col-start-1 row-start-1 max-h-28 min-h-11 overflow-hidden whitespace-pre-wrap px-3 py-3 text-base leading-5 [overflow-wrap:anywhere]"
                    >
                        {draft}{'\u200b'}
                    </div>
                    <textarea
                        id={inputId}
                        ref={inputRef}
                        rows={1}
                        maxLength={2000}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onFocus={onFocus}
                        onClick={onFocus}
                        readOnly={busy}
                        aria-disabled={busy}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                                event.preventDefault();
                                if (canSend) {
                                    onSend(draft);
                                }
                            }
                        }}
                        placeholder="Message Nyuki…"
                        enterKeyHint="send"
                        aria-describedby={`${inputId}-disclaimer`}
                        className="col-start-1 row-start-1 h-full max-h-28 min-h-11 w-full resize-none rounded-xl border-0 bg-transparent px-3 py-3 text-base leading-5 text-olive-950 placeholder:text-olive-500 focus:outline-none focus:ring-0"
                    />
                </div>
                <button
                    type="submit"
                    disabled={!canSend}
                    aria-label="Send"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-olive-900 text-white transition hover:bg-olive-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600 disabled:bg-olive-100 disabled:text-olive-600"
                >
                    <SendArrowMark className="h-5 w-5" />
                </button>
            </form>
            <p id={`${inputId}-disclaimer`} className="mt-1.5 text-center text-xs leading-snug text-olive-600">
                Nyuki is AI and can make mistakes. Always cross-check important details.
            </p>
        </div>
    );
}

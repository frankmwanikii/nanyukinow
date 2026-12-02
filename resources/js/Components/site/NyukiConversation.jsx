import {
    BookmarkMark,
    CalendarMark,
    EatMark,
    ForwardMark,
    NyukiMark,
    StayMark,
} from '@/Components/site/Mark';
import NyukiMessageBubble from '@/Components/site/NyukiMessageBubble';
import { useEffect, useRef } from 'react';

const promptIcons = [EatMark, StayMark, CalendarMark, BookmarkMark];

export default function NyukiConversation({ messages, prompts, onAsk, busy, compact = false }) {
    const listRef = useRef(null);
    const latestQuestionRef = useRef(null);
    const latestQuestion = messages.findLast((message) => message.role === 'user');
    const hasMessages = messages.length > 0;
    const latestQuestionId = latestQuestion?.id;

    useEffect(() => {
        const list = listRef.current;
        const question = latestQuestionRef.current;
        if (list && question) {
            list.scrollTop += question.getBoundingClientRect().top - list.getBoundingClientRect().top - 12;
        }
    }, [latestQuestionId]);

    const askFromConversation = (question) => {
        listRef.current?.focus({ preventScroll: true });
        onAsk(question);
    };

    return (
        <div
            ref={listRef}
            tabIndex={0}
            role="region"
            aria-label="Nyuki chat"
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${compact ? 'px-4 py-5' : 'px-4 py-5 sm:px-8 sm:py-8'}`}
        >
            <div role="log" aria-label="Conversation" aria-relevant="additions text" className={`mx-auto flex max-w-[46rem] min-w-0 flex-col ${compact ? 'gap-5' : 'gap-6 sm:gap-8'}`}>
                {messages.map((message, index) => (
                    <div
                        key={message.id}
                        ref={message.id === latestQuestionId ? latestQuestionRef : null}
                        className="min-w-0"
                    >
                        <NyukiMessageBubble
                            {...message}
                            compact={compact}
                            showSuggestions={index === messages.length - 1 && !busy && message.role === 'assistant'}
                            onAsk={askFromConversation}
                        />
                    </div>
                ))}
            </div>
            {!hasMessages && (
                <div className={`mx-auto flex min-h-full max-w-[40rem] flex-col justify-center ${compact ? 'gap-4' : 'gap-6 sm:gap-8'}`}>
                    <div className={`relative isolate overflow-hidden rounded-[1.5rem] bg-olive-900 text-white ${compact ? 'p-5' : 'p-6 sm:p-9'}`}>
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-10 -top-20 -z-10 h-64 w-64 rounded-full border border-mustard/20 shadow-[0_0_0_1.25rem_rgba(242,184,46,0.07),0_0_0_2.5rem_rgba(242,184,46,0.04)]"
                        />
                        <span className={`mb-4 inline-flex items-center justify-center rounded-2xl bg-mustard text-olive-950 ${compact ? 'h-10 w-10' : 'h-12 w-12 sm:h-14 sm:w-14'}`}>
                            <NyukiMark className={compact ? 'h-6 w-6' : 'h-8 w-8'} />
                        </span>
                        <h1 className={`font-display leading-tight ${compact ? 'text-2xl' : 'text-3xl sm:text-5xl'}`}>
                            Ask Nyuki
                        </h1>
                        <p className={`mt-2 max-w-[34ch] leading-relaxed text-olive-100 ${compact ? 'text-sm' : 'text-sm sm:text-base'}`}>
                            Find places to eat, things to do, and local listings around Nanyuki.
                        </p>
                    </div>

                    {prompts.length > 0 && (
                        <ul aria-label="Suggested questions" className={`grid grid-cols-1 gap-2 ${compact ? '' : 'sm:grid-cols-2 sm:gap-3'}`}>
                            {prompts.map((prompt, index) => {
                                const PromptIcon = promptIcons[index] || ForwardMark;

                                return (
                                    <li key={prompt} className="min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => askFromConversation(prompt)}
                                            disabled={busy}
                                            className="group flex h-full min-h-12 w-full items-center gap-2.5 rounded-2xl border border-olive-200/70 bg-white px-3 py-2 text-left text-sm font-medium leading-snug text-olive-900 transition hover:border-olive-400 hover:bg-olive-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-600 disabled:opacity-60"
                                        >
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-olive-50 text-olive-700 group-hover:bg-olive-100">
                                                <PromptIcon className="h-4 w-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">{prompt}</span>
                                            <ForwardMark className="h-4 w-4 shrink-0 text-olive-500" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}

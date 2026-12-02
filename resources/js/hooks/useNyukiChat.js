import { trackAnalyticsEvent } from '@/lib/analytics';
import { askNyuki } from '@/lib/nyukiChatApi';
import { useCallback, useState } from 'react';

/**
 * Browser-session Nyuki chat (history lives in React state only).
 */
export default function useNyukiChat() {
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const ask = useCallback(async (text) => {
        const q = String(text || '').trim();
        if (!q || busy) {
            return;
        }

        const history = messages
            .filter((message) => !message.pending && !message.error)
            .slice(-12)
            .map((message) => ({
                role: message.role,
                content: Array.from(message.body).slice(0, 4000).join(''),
                ...(message.citations?.length ? {
                    listing_ids: message.citations.slice(0, 4).map(({ id }) => id).filter(Number.isInteger),
                } : {}),
            }));

        const userId = `u-${Date.now()}`;
        const pendingId = `p-${Date.now()}`;

        setError(null);
        setDraft('');
        setBusy(true);
        setMessages((prev) => [
            ...prev,
            { id: userId, role: 'user', body: q },
            {
                id: pendingId,
                role: 'assistant',
                body: '',
                pending: true,
            },
        ]);

        try {
            const result = await askNyuki({ message: q, history });
            if (result.lookup) {
                trackAnalyticsEvent('Nyuki Directory Lookup', {
                    kind: result.lookup,
                    hasResults: result.citations.length > 0 ? 'yes' : 'no',
                });
            }
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === pendingId
                        ? {
                              id: pendingId,
                              role: 'assistant',
                              body:
                                  result.reply ||
                                  'I could not form an answer. Try another question.',
                              citations: result.citations,
                              lookup: result.lookup,
                              followUps: result.followUps,
                              exploreCta: result.exploreCta,
                          }
                        : m,
                ),
            );
        } catch (e) {
            const message =
                e?.message ||
                'Nyuki could not answer right now. Try again in a moment.';
            const errorKind =
                e?.code === 'busy' || e?.status === 429 ? 'busy' : 'error';
            setError(message);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === pendingId
                        ? {
                              id: pendingId,
                              role: 'assistant',
                              body: message,
                              error: true,
                              errorKind,
                          }
                        : m,
                ),
            );
        } finally {
            setBusy(false);
        }
    }, [busy, messages]);

    return {
        messages,
        draft,
        setDraft,
        busy,
        error,
        ask,
    };
}

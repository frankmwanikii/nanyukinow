import { useEffect, useState } from 'react';
import FieldLabel from './FieldLabel';
import FieldError from './FieldError';
import { fieldClass, help as helpClass } from './fieldStyles';
import {
    bookingLinkError,
    parseBookingLink,
    serializeBookingLink,
} from '@/utils/bookingLink';

const CHANNELS = [
    { id: 'website', label: 'Website' },
    { id: 'whatsapp', label: 'WhatsApp' },
];

export default function BookingLinkField({
    id = 'detail_booking_url',
    label = 'Book now',
    value = '',
    onChange,
    help,
    required = false,
    error = null,
}) {
    const initial = parseBookingLink(value);
    const [channel, setChannel] = useState(initial.channel);
    const [website, setWebsite] = useState(initial.website);
    const [whatsapp, setWhatsapp] = useState(initial.whatsapp);

    useEffect(() => {
        const next = parseBookingLink(value);
        const current = serializeBookingLink(channel, website, whatsapp);
        if ((value || '') !== current) {
            setChannel(next.channel);
            setWebsite(next.website);
            setWhatsapp(next.whatsapp);
        }
        // Only re-sync when the saved value changes from outside.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    const localError = bookingLinkError(channel, website, whatsapp);
    const showError = error || localError;

    const commit = (nextChannel, nextWebsite, nextWhatsapp) => {
        onChange?.(
            serializeBookingLink(nextChannel, nextWebsite, nextWhatsapp),
        );
    };

    const switchChannel = (nextChannel) => {
        setChannel(nextChannel);
        commit(nextChannel, website, whatsapp);
    };

    return (
        <div>
            <FieldLabel htmlFor={id} required={required}>
                {label}
            </FieldLabel>

            <div
                className="mb-3 grid grid-cols-2 gap-1 border border-olive-900/15 bg-olive-50 p-1 dark:border-olive-700 dark:bg-olive-950"
                role="tablist"
                aria-label="Book now method"
            >
                {CHANNELS.map((option) => {
                    const active = channel === option.id;
                    return (
                        <button
                            key={option.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => switchChannel(option.id)}
                            className={`px-3 py-2 text-sm font-semibold transition ${
                                active
                                    ? 'bg-olive-900 text-white dark:bg-mustard dark:text-earth-dusk'
                                    : 'text-olive-700 hover:bg-white/70 dark:text-olive-200 dark:hover:bg-olive-900'
                            }`}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>

            {channel === 'website' ? (
                <input
                    id={id}
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    className={fieldClass(Boolean(showError))}
                    value={website}
                    onChange={(e) => {
                        const next = e.target.value;
                        setWebsite(next);
                        commit('website', next, whatsapp);
                    }}
                    placeholder="https://…"
                    required={required}
                />
            ) : (
                <input
                    id={id}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    className={fieldClass(Boolean(showError))}
                    value={whatsapp}
                    onChange={(e) => {
                        const next = e.target.value.replace(/[^\d+\s]/g, '');
                        setWhatsapp(next);
                        commit('whatsapp', website, next);
                    }}
                    placeholder="2547XXXXXXXX"
                    required={required}
                />
            )}

            {showError ? <FieldError message={showError} /> : null}
            {help ? <p className={helpClass}>{help}</p> : null}
        </div>
    );
}

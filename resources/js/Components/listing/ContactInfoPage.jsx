import { usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useRef, useState } from 'react';
import DetailSection from './DetailSection';
import RecaptchaField from './RecaptchaField';
import RichTextEditor from '@/Components/listing-form/RichTextEditor';
import {
    field as fieldClass,
    label as labelClass,
} from '@/Components/listing-form/fieldStyles';
import {
    CheckMark,
    CloseMark,
    MailMark,
    PhoneMark,
    PinMark,
    SendArrowMark,
    UploadMark,
} from '@/Components/site/Mark';
import { showSuccessToast } from '@/Components/site/SuccessToast';

const MAX_FILES = 5;
const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT =
    '.jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,image/jpeg,image/png,image/webp,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function isImage(file) {
    return String(file.type || '').startsWith('image/');
}

function formatBytes(size) {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function InstagramIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
            <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="5"
                stroke="currentColor"
                strokeWidth="1.8"
            />
            <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
        </svg>
    );
}

function FacebookIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
            <path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.2l.8-3H14V9z" />
        </svg>
    );
}

function TikTokIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
            <path d="M19.6 8.3a6.7 6.7 0 0 1-3.9-1.2v7.1a5.9 5.9 0 1 1-5.1-5.8v2.9a3 3 0 1 0 2.2 2.9V2.5h2.8a6.7 6.7 0 0 0 4 4.2v1.6z" />
        </svg>
    );
}

function WhatsAppIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
    );
}

function YouTubeIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
            <path d="M23 12.2s0-3.4-.4-5a3 3 0 0 0-2.1-2.1C18.7 4.6 12 4.6 12 4.6s-6.7 0-8.5.5A3 3 0 0 0 1.4 7.2C1 8.8 1 12.2 1 12.2s0 3.4.4 5a3 3 0 0 0 2.1 2.1c1.8.5 8.5.5 8.5.5s6.7 0 8.5-.5a3 3 0 0 0 2.1-2.1c.4-1.6.4-5 .4-5zM9.8 15.5v-6.6l5.7 3.3-5.7 3.3z" />
        </svg>
    );
}

function LinkedInIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
            <path d="M6.5 9.5H3.7V20h2.8V9.5zM5.1 4A1.6 1.6 0 1 0 5.1 7.2 1.6 1.6 0 0 0 5.1 4zM20.3 13.2c0-3-1.6-4.4-3.8-4.4a3.3 3.3 0 0 0-2.9 1.6h-.1V9.5H10.8c0 .8 0 10.5 0 10.5h2.8v-5.9c0-.3 0-.6.1-.8a2.2 2.2 0 0 1 2.1-1.5c1.5 0 2.1 1.1 2.1 2.8V20h2.8v-6.8z" />
        </svg>
    );
}

function XIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
            <path d="M17.3 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.4 21H2.3l7.3-8.3L2 3h6.4l4.4 5.8L17.3 3zm-1.1 16.2h1.7L7.9 4.7H6.1l10.1 14.5z" />
        </svg>
    );
}

const fieldIdleClass = fieldClass;
const fieldErrorClass = `${fieldClass} border-rose-500 focus:border-rose-600`;
const fieldOkClass = `${fieldClass} border-emerald-600 focus:border-emerald-700`;

/** Requires local-part@domain.tld with a real TLD (2+ letters). */
const EMAIL_RE =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/;

const MAX_MESSAGE_WORDS = 200;

function plainTextFromHtml(html) {
    if (typeof document === 'undefined') {
        return String(html || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    const div = document.createElement('div');
    div.innerHTML = String(html || '');
    return (div.textContent || '').replace(/\u200b/g, '').replace(/\s+/g, ' ').trim();
}

function countWords(html) {
    const text = plainTextFromHtml(html);
    if (!text) {
        return 0;
    }
    return text.split(' ').filter(Boolean).length;
}

function validateContactField(name, value) {
    const raw = String(value ?? '');
    const trimmed = raw.trim();

    switch (name) {
        case 'firstName':
            if (!trimmed) return 'First name is required.';
            if (trimmed.length < 2) return 'Enter at least 2 characters.';
            if (trimmed.length > 80) return 'First name is too long.';
            return '';
        case 'lastName':
            if (!trimmed) return 'Last name is required.';
            if (trimmed.length < 2) return 'Enter at least 2 characters.';
            if (trimmed.length > 80) return 'Last name is too long.';
            return '';
        case 'email':
            if (!trimmed) return 'Email is required so they can reply.';
            if (trimmed.length > 255) return 'Email is too long.';
            if (/\s/.test(raw)) return 'Email can’t contain spaces.';
            if (!trimmed.includes('@')) return 'Include an @ in the email address.';
            if (trimmed.endsWith('@') || trimmed.startsWith('@')) {
                return 'Enter a complete email like name@example.com.';
            }
            if (!trimmed.includes('.')) {
                return 'Email needs a domain ending (e.g. .com, .co.ke).';
            }
            if (!EMAIL_RE.test(trimmed)) {
                return 'Enter a valid email address (e.g. name@example.com).';
            }
            return '';
        case 'phone':
            if (!trimmed) return '';
            if (trimmed.length > 40) return 'Phone number is too long.';
            if (!/^[+\d][\d\s()-]{5,}$/.test(trimmed)) {
                return 'Enter a valid phone number.';
            }
            return '';
        case 'message': {
            const text = plainTextFromHtml(raw);
            if (!text) return 'Please write a message.';
            if (text.length < 10) return 'Message is too short (min 10 characters).';
            if (countWords(raw) > MAX_MESSAGE_WORDS) {
                return `Messages can be at most ${MAX_MESSAGE_WORDS} words.`;
            }
            return '';
        }
        default:
            return '';
    }
}

function FieldStatus({ error, ok }) {
    if (error) {
        return (
            <p
                className="mt-1.5 text-xs font-medium leading-snug text-red-600"
                role="alert"
            >
                {error}
            </p>
        );
    }
    if (ok) {
        return (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-olive-700">
                <CheckMark className="h-3.5 w-3.5 text-olive-700" />
                Looks good
            </p>
        );
    }
    return null;
}

function ContactMethod({
    href,
    icon: Icon,
    label,
    value,
    external = false,
}) {
    const className =
        'group flex min-h-14 min-w-0 items-center gap-3 border border-olive-900/15 bg-white px-3.5 py-3 transition hover:border-mustard hover:bg-mustard/10 focus:outline-none focus-visible:border-mustard';
    const body = (
        <>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-olive-900/15 text-olive-800 transition group-hover:border-mustard group-hover:bg-mustard group-hover:text-olive-950">
                <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-olive-800">
                    {label}
                </span>
                <span className="mt-0.5 block truncate text-sm text-olive-600">
                    {value}
                </span>
            </span>
        </>
    );

    if (!href) {
        return <div className={className}>{body}</div>;
    }

    return (
        <a
            href={href}
            {...(external
                ? { target: '_blank', rel: 'noreferrer' }
                : {})}
            className={className}
        >
            {body}
        </a>
    );
}

export function ContactMessageForm({
    listing,
    framed = true,
    onSuccess = null,
}) {
    const fileInputRef = useRef(null);
    const { auth } = usePage().props;
    const user = auth?.user;
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState(user?.email || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [message, setMessage] = useState('');
    const [docs, setDocs] = useState([]);
    const [captchaToken, setCaptchaToken] = useState('');
    const [captchaError, setCaptchaError] = useState('');
    const [fileError, setFileError] = useState('');
    const [formError, setFormError] = useState('');
    const [sending, setSending] = useState(false);
    const [sendProgress, setSendProgress] = useState(0);
    const [sent, setSent] = useState(false);
    const [touched, setTouched] = useState({});
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        if (user?.name) {
            const parts = String(user.name).trim().split(/\s+/);
            setFirstName((prev) => prev || parts[0] || '');
            setLastName((prev) => prev || parts.slice(1).join(' ') || '');
        }
        if (user?.email) {
            setEmail((prev) => prev || user.email);
        }
        if (user?.phone) {
            setPhone((prev) => prev || user.phone);
        }
    }, [user]);

    useEffect(() => {
        return () => {
            docs.forEach((doc) => {
                if (doc.previewUrl) URL.revokeObjectURL(doc.previewUrl);
            });
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const messageWordCount = useMemo(() => countWords(message), [message]);

    const fieldErrors = useMemo(
        () => ({
            firstName: validateContactField('firstName', firstName),
            lastName: validateContactField('lastName', lastName),
            email: validateContactField('email', email),
            phone: validateContactField('phone', phone),
            message: validateContactField('message', message),
        }),
        [firstName, lastName, email, phone, message],
    );

    const updateField = (name, value, setter) => {
        setter(value);
        setTouched((prev) => ({ ...prev, [name]: true }));
        if (formError) setFormError('');
        if (sent) setSent(false);
    };

    const markTouched = (name) => {
        setTouched((prev) => ({ ...prev, [name]: true }));
    };

    const showError = (name) =>
        touched[name] || submitted ? fieldErrors[name] : '';

    const showOk = (name) => {
        if (!(touched[name] || submitted)) return false;
        if (fieldErrors[name]) return false;
        // Phone is optional — only show ok when something valid was entered.
        if (name === 'phone' && !String(phone).trim()) return false;
        return true;
    };

    const inputClass = (name) => {
        if (showError(name)) return fieldErrorClass;
        if (showOk(name)) return fieldOkClass;
        return fieldIdleClass;
    };

    const formIsValid = !Object.values(fieldErrors).some(Boolean);

    const clearDocs = () => {
        setDocs((prev) => {
            prev.forEach((doc) => {
                if (doc.previewUrl) URL.revokeObjectURL(doc.previewUrl);
            });
            return [];
        });
        setFileError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const addFiles = (picked) => {
        if (!picked?.length) return;

        setFileError('');
        const incoming = [];

        for (const file of picked) {
            if (docs.length + incoming.length >= MAX_FILES) {
                setFileError(`You can upload up to ${MAX_FILES} files.`);
                break;
            }
            if (file.size > MAX_BYTES) {
                setFileError(`${file.name} is larger than 8MB.`);
                continue;
            }

            const id = `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`;
            const previewUrl = isImage(file) ? URL.createObjectURL(file) : null;
            incoming.push({
                id,
                file,
                previewUrl,
                progress: 0,
                status: 'ready',
            });
        }

        if (!incoming.length) return;

        setDocs((prev) => [...prev, ...incoming]);
    };

    const onFileChange = (e) => {
        addFiles(Array.from(e.target.files || []));
        e.target.value = '';
    };

    const onDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        addFiles(Array.from(e.dataTransfer.files || []));
    };

    const removeFile = (id) => {
        setDocs((prev) => {
            const target = prev.find((doc) => doc.id === id);
            if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((doc) => doc.id !== id);
        });
        setFileError('');
    };

    const uploading = docs.some((doc) => doc.status === 'uploading');

    const submit = async (e) => {
        e.preventDefault();
        setCaptchaError('');
        setFormError('');
        setSubmitted(true);
        setTouched({
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            message: true,
        });

        if (!formIsValid) {
            setFormError('Please fix the highlighted fields.');
            return;
        }
        if (!captchaToken) {
            setCaptchaError('Please complete the security check.');
            return;
        }
        if (uploading || sending) return;
        if (!listing?.slug) {
            setFormError('This listing can’t receive messages right now.');
            return;
        }

        setSending(true);
        setSendProgress(0);
        const hasFiles = docs.some((doc) => doc?.file);
        if (hasFiles) {
            setDocs((prev) =>
                prev.map((doc) =>
                    doc.file
                        ? { ...doc, progress: 0, status: 'uploading' }
                        : doc,
                ),
            );
        }
        try {
            const formData = new FormData();
            formData.append('first_name', firstName.trim());
            formData.append('last_name', lastName.trim());
            formData.append('email', email.trim());
            if (phone.trim()) {
                formData.append('phone', phone.trim());
            }
            formData.append('message', message.trim());
            formData.append('g-recaptcha-response', captchaToken);

            docs.forEach((doc) => {
                if (doc?.file) {
                    formData.append('attachments[]', doc.file, doc.file.name);
                }
            });

            const { data } = await axios.post(
                route('listings.contact', listing.slug),
                formData,
                {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    onUploadProgress: (event) => {
                        const pct = event.total
                            ? Math.round((event.loaded / event.total) * 100)
                            : event.loaded > 0
                              ? 50
                              : 0;
                        setSendProgress(pct);
                        if (hasFiles) {
                            setDocs((prev) =>
                                prev.map((doc) =>
                                    doc.file
                                        ? {
                                              ...doc,
                                              progress: pct,
                                              status:
                                                  pct >= 100
                                                      ? 'done'
                                                      : 'uploading',
                                          }
                                        : doc,
                                ),
                            );
                        }
                    },
                },
            );

            setFirstName('');
            setLastName('');
            setEmail(user?.email || '');
            setPhone(user?.phone || '');
            setMessage('');
            clearDocs();
            setCaptchaToken('');
            setTouched({});
            setSubmitted(false);
            setSent(true);
            showSuccessToast(
                data?.message || 'Message sent successfully.',
            );
            onSuccess?.(data);
            window.setTimeout(() => setSent(false), 8000);
        } catch (err) {
            const serverErrors = err?.response?.data?.errors || {};
            const message =
                err?.response?.data?.message ||
                serverErrors.message?.[0] ||
                serverErrors.email?.[0] ||
                serverErrors.first_name?.[0] ||
                serverErrors['attachments.0']?.[0] ||
                serverErrors.attachments?.[0] ||
                'Could not send your message. Please try again.';

            setSubmitted(true);
            setTouched({
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                message: true,
            });
            setFormError(message);
            if (
                serverErrors['attachments.0']?.[0] ||
                serverErrors.attachments?.[0]
            ) {
                setFileError(
                    serverErrors['attachments.0']?.[0] ||
                        serverErrors.attachments?.[0],
                );
            }
        } finally {
            setSending(false);
            setSendProgress(0);
        }
    };

    const form = (
        <>
            <form
                onSubmit={submit}
                className="space-y-5"
                encType="multipart/form-data"
                noValidate
            >
                {framed ? (
                    <p className="text-sm leading-relaxed text-earth-dusk/80">
                        We reply within minutes in Messages and by email.
                    </p>
                ) : null}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                        <label htmlFor="contact-fname" className={labelClass}>
                            First name{' '}
                            <span className="text-rose-600" aria-hidden="true">
                                *
                            </span>
                            <span className="sr-only"> (required)</span>
                        </label>
                        <input
                            id="contact-fname"
                            type="text"
                            value={firstName}
                            onChange={(e) =>
                                updateField(
                                    'firstName',
                                    e.target.value,
                                    setFirstName,
                                )
                            }
                            onBlur={() => markTouched('firstName')}
                            placeholder="Your first name"
                            autoComplete="given-name"
                            aria-invalid={Boolean(showError('firstName'))}
                            className={inputClass('firstName')}
                        />
                        <FieldStatus
                            error={showError('firstName')}
                            ok={showOk('firstName')}
                        />
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="contact-lname" className={labelClass}>
                            Last name{' '}
                            <span className="text-rose-600" aria-hidden="true">
                                *
                            </span>
                            <span className="sr-only"> (required)</span>
                        </label>
                        <input
                            id="contact-lname"
                            type="text"
                            value={lastName}
                            onChange={(e) =>
                                updateField(
                                    'lastName',
                                    e.target.value,
                                    setLastName,
                                )
                            }
                            onBlur={() => markTouched('lastName')}
                            placeholder="Your last name"
                            autoComplete="family-name"
                            aria-invalid={Boolean(showError('lastName'))}
                            className={inputClass('lastName')}
                        />
                        <FieldStatus
                            error={showError('lastName')}
                            ok={showOk('lastName')}
                        />
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                        <label htmlFor="contact-email" className={labelClass}>
                            Your email{' '}
                            <span className="text-rose-600" aria-hidden="true">
                                *
                            </span>
                            <span className="sr-only"> (required)</span>
                        </label>
                        <input
                            id="contact-email"
                            type="text"
                            inputMode="email"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            value={email}
                            onChange={(e) =>
                                updateField('email', e.target.value, setEmail)
                            }
                            onBlur={() => markTouched('email')}
                            placeholder="name@example.com"
                            autoComplete="email"
                            aria-invalid={Boolean(showError('email'))}
                            className={inputClass('email')}
                        />
                        <FieldStatus
                            error={showError('email')}
                            ok={showOk('email')}
                        />
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="contact-phone" className={labelClass}>
                            Phone
                        </label>
                        <input
                            id="contact-phone"
                            type="tel"
                            value={phone}
                            onChange={(e) =>
                                updateField('phone', e.target.value, setPhone)
                            }
                            onBlur={() => markTouched('phone')}
                            placeholder="+254 7XX XXX XXX"
                            autoComplete="tel"
                            aria-invalid={Boolean(showError('phone'))}
                            className={inputClass('phone')}
                        />
                        <FieldStatus
                            error={showError('phone')}
                            ok={showOk('phone')}
                        />
                    </div>
                </div>
                <div className="min-w-0">
                    <RichTextEditor
                        id="contact-message"
                        label="Message"
                        required
                        value={message}
                        onChange={(html) =>
                            updateField('message', html, setMessage)
                        }
                        onBlur={() => markTouched('message')}
                        placeholder="How should we help you?"
                        error={showError('message')}
                        ok={showOk('message')}
                        allowImages={false}
                        help={`${messageWordCount} / ${MAX_MESSAGE_WORDS} words${
                            framed ? ' · We reply within minutes.' : ''
                        }`}
                    />
                </div>

                <div>
                    <p className={labelClass}>Attach files</p>
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                        }}
                        onDrop={onDrop}
                        className="flex w-full flex-col items-center justify-center border border-dashed border-olive-900/25 bg-olive-50/40 px-4 py-7 text-center transition hover:border-mustard hover:bg-mustard/10 focus:outline-none focus-visible:border-mustard"
                    >
                        <UploadMark className="h-8 w-8 text-olive-700" />
                        <span className="mt-2.5 text-sm font-semibold text-earth-dusk">
                            Drop files here or click to upload
                        </span>
                        <span className="mt-1 text-xs text-olive-500">
                            JPG, PNG, WEBP, GIF, PDF · max 8MB · up to 5 files
                        </span>
                    </button>
                    <input
                        ref={fileInputRef}
                        id="contact-file"
                        type="file"
                        multiple
                        accept={ACCEPT}
                        onChange={onFileChange}
                        className="sr-only"
                    />

                    {docs.length > 0 ? (
                        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {docs.map((doc) => (
                                <li
                                    key={doc.id}
                                    className="relative overflow-hidden border border-olive-900/15 bg-olive-50"
                                >
                                    <div className="relative aspect-[4/3] bg-olive-100">
                                        {doc.previewUrl ? (
                                            <img
                                                src={doc.previewUrl}
                                                alt=""
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-olive-600">
                                                <span className="line-clamp-3 text-center text-xs font-semibold">
                                                    {doc.file.name}
                                                </span>
                                            </div>
                                        )}

                                        {doc.status === 'uploading' ? (
                                            <div className="absolute inset-0 flex flex-col justify-end bg-earth-dusk/45 p-2.5">
                                                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-white">
                                                    <span>Uploading…</span>
                                                    <span>{doc.progress}%</span>
                                                </div>
                                                <div className="h-1.5 overflow-hidden bg-white/30">
                                                    <div
                                                        className="h-full bg-mustard transition-[width] duration-150"
                                                        style={{
                                                            width: `${doc.progress}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ) : null}
                                    </div>

                                    <div className="flex items-start justify-between gap-2 px-2.5 py-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold text-olive-900">
                                                {doc.file.name}
                                            </p>
                                            <p className="text-[11px] text-olive-500">
                                                {doc.status === 'uploading'
                                                    ? `Uploading ${doc.progress}%`
                                                    : formatBytes(doc.file.size)}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(doc.id)}
                                            className="flex h-7 w-7 shrink-0 items-center justify-center border border-olive-900/20 bg-white text-olive-700 transition hover:border-mustard hover:bg-mustard"
                                            aria-label={`Remove ${doc.file.name}`}
                                        >
                                            <CloseMark className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : null}

                    {fileError ? (
                        <p className="mt-1.5 text-xs font-medium text-red-600">
                            {fileError}
                        </p>
                    ) : null}
                </div>

                <RecaptchaField
                    value={captchaToken}
                    onChange={(token) => {
                        setCaptchaToken(token);
                        if (token) setCaptchaError('');
                    }}
                    error={captchaError}
                />

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-olive-900/10 pt-5">
                    <button
                        type="submit"
                        disabled={uploading || sending || (submitted && !formIsValid)}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-olive-900 bg-olive-900 px-6 py-3 text-sm font-semibold text-white transition hover:border-mustard hover:bg-mustard hover:text-olive-950 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {uploading || (sending && sendProgress > 0)
                            ? `Uploading ${sendProgress || 0}%`
                            : sending
                              ? 'Sending…'
                              : 'Send message'}
                        <SendArrowMark className="h-4 w-4" />
                    </button>
                </div>
                {formError ? (
                    <p className="text-sm font-medium text-red-600">{formError}</p>
                ) : null}
            </form>

            {sent ? (
                <div
                    role="status"
                    aria-live="polite"
                    className="mt-5 flex items-start gap-3 border border-olive-900/15 bg-olive-50 px-4 py-3.5"
                >
                    <CheckMark className="mt-0.5 h-5 w-5 shrink-0 text-olive-800" />
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-earth-dusk">
                            Message sent successfully
                        </p>
                        <p className="mt-0.5 text-sm text-olive-600">
                            We reply within minutes in Messages and by email.
                        </p>
                    </div>
                </div>
            ) : null}
        </>
    );

    if (!framed) {
        return form;
    }

    return (
        <DetailSection title="Send us a message">{form}</DetailSection>
    );
}

export default function ContactInfoPage({ listing }) {
    const tel = listing.phone
        ? `tel:${String(listing.phone).replace(/\s+/g, '')}`
        : null;
    const email = listing.email || listing.agent?.email || null;
    const socials = listing.socials || {};

    const socialLinks = [
        socials.instagram
            ? { label: 'Instagram', href: socials.instagram, icon: InstagramIcon }
            : null,
        socials.facebook
            ? { label: 'Facebook', href: socials.facebook, icon: FacebookIcon }
            : null,
        socials.youtube
            ? { label: 'YouTube', href: socials.youtube, icon: YouTubeIcon }
            : null,
        socials.tiktok
            ? { label: 'TikTok', href: socials.tiktok, icon: TikTokIcon }
            : null,
        socials.linkedin
            ? { label: 'LinkedIn', href: socials.linkedin, icon: LinkedInIcon }
            : null,
        socials.x
            ? { label: 'X', href: socials.x, icon: XIcon }
            : null,
        socials.whatsapp
            ? { label: 'WhatsApp', href: socials.whatsapp, icon: WhatsAppIcon }
            : null,
    ].filter(Boolean);

    const address = String(listing.address || '').trim() || null;
    const hasContactDetails = Boolean(
        tel || email || address || socialLinks.length,
    );

    const contactPanel = hasContactDetails ? (
        <DetailSection title="Contact">
            <div className="flex flex-col gap-2.5">
                {address ? (
                    <ContactMethod
                        icon={PinMark}
                        label="Address"
                        value={address}
                    />
                ) : null}
                {tel ? (
                    <ContactMethod
                        href={tel}
                        icon={PhoneMark}
                        label="Phone"
                        value={listing.phone}
                    />
                ) : null}
                {email ? (
                    <ContactMethod
                        href={`mailto:${email}`}
                        icon={MailMark}
                        label="Email"
                        value={email}
                    />
                ) : null}
                {socialLinks.map((item) => (
                    <ContactMethod
                        key={item.label}
                        href={item.href}
                        icon={item.icon}
                        label={item.label}
                        value={
                            item.label === 'WhatsApp'
                                ? 'Chat on WhatsApp'
                                : `Visit ${item.label}`
                        }
                        external
                    />
                ))}
            </div>
        </DetailSection>
    ) : null;

    return (
        <div className="mx-auto grid max-w-site gap-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)] lg:items-start lg:gap-5">
            {/* Mobile: contact first for quick reach; desktop: form main, contact side */}
            <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-2 lg:sticky lg:top-36">
                {contactPanel}
            </div>
            <div className="order-2 min-w-0 lg:order-1">
                <ContactMessageForm listing={listing} />
            </div>
        </div>
    );
}

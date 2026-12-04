import AdminLayout from '@/Layouts/AdminLayout';
import {
    AdminButton,
    AdminCheckbox,
    AdminTextarea,
    PageHeader,
    StatusBadge,
} from '@/Components/Admin/ui';
import RichTextEditor from '@/Components/listing-form/RichTextEditor';
import Modal from '@/Components/Modal';
import CloseButton from '@/Components/site/CloseButton';
import { Head, Link, useForm } from '@inertiajs/react';
import { useId, useState } from 'react';

const REJECT_REASON_PRESETS = [
    'Document is blurry or unreadable',
    'Document does not match this listing',
    'Business permit or license is expired',
    'Wrong document type was uploaded',
    'Name on the document does not match the owner',
    'Need a clearer trade license or permit',
];

function formatDate(iso) {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    } catch {
        return '—';
    }
}

function formatBytes(size) {
    const n = Number(size);
    if (!Number.isFinite(n) || n <= 0) return null;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageDoc(doc = {}) {
    if (doc.mime && String(doc.mime).startsWith('image/')) {
        return true;
    }
    const probe = `${doc.name || ''} ${doc.url || ''}`;
    return /\.(jpe?g|png|webp|gif)(\?|$)/i.test(probe);
}

function isPdfDoc(doc = {}) {
    if (doc.mime && String(doc.mime).includes('pdf')) {
        return true;
    }
    const probe = `${doc.name || ''} ${doc.url || ''}`;
    return /\.pdf(\?|$)/i.test(probe);
}

function documentOpenUrl(doc) {
    if (!doc?.download_url) {
        return doc?.url || '#';
    }

    const sep = doc.download_url.includes('?') ? '&' : '?';
    return `${doc.download_url}${sep}inline=1`;
}

function documentKind(doc) {
    if (doc.mime) {
        return doc.mime;
    }
    if (isPdfDoc(doc)) {
        return 'PDF';
    }
    if (isImageDoc(doc)) {
        return 'Image';
    }
    return null;
}

function BackMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
                d="M19 12H5M11 18l-6-6 6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function ExternalMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
            <path
                d="M7 17 17 7M9 7h8v8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function DownloadMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
                d="M12 4v10M8 10l4 4 4-4M5 18h14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function FileMark({ className = 'h-6 w-6' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                d="M8 4h6l4 4v12H8V4Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M14 4v4h4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function CheckMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
                d="M5 12.5 10 17l9-10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function RejectMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
                d="M7 7l10 10M17 7 7 17"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <dt className="text-sm text-olive-500">{label}</dt>
            <dd className="mt-1 text-sm font-semibold text-olive-950 dark:text-olive-50">
                {children}
            </dd>
        </div>
    );
}

function SectionHeading({ children, aside = null }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-tight text-olive-950 dark:text-olive-50">
                {children}
            </h2>
            {aside}
        </div>
    );
}

function TextLink({ href, children, external = false }) {
    const className =
        'inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-olive-800 underline-offset-2 hover:underline dark:text-olive-100';

    if (external) {
        return (
            <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className={className}
            >
                {children}
                <ExternalMark />
            </a>
        );
    }

    return (
        <Link href={href} className={className}>
            {children}
        </Link>
    );
}

function DocumentMeta({ doc }) {
    const size = formatBytes(doc.size);
    const kind = documentKind(doc);

    return (
        <p className="truncate text-sm text-olive-500">
            {[kind, size].filter(Boolean).join(', ') || 'Supporting file'}
        </p>
    );
}

function DocumentRow({ doc }) {
    return (
        <li className="flex flex-col gap-3 border border-olive-200 bg-white px-3 py-3 dark:border-olive-700 dark:bg-olive-950 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-olive-200 bg-olive-50 dark:border-olive-700 dark:bg-olive-900">
                    {isImageDoc(doc) ? (
                        <img
                            src={doc.url}
                            alt=""
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <span className="text-olive-500">
                            <FileMark className="h-5 w-5" />
                        </span>
                    )}
                </div>
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-olive-950 dark:text-olive-50">
                        {doc.name || 'Document'}
                    </p>
                    <DocumentMeta doc={doc} />
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <a
                    href={documentOpenUrl(doc)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 border border-olive-300 bg-white px-3 text-sm font-semibold text-olive-900 hover:bg-olive-50 sm:flex-none dark:border-olive-600 dark:bg-olive-900 dark:text-olive-50 dark:hover:bg-olive-800"
                >
                    Open
                    <ExternalMark />
                </a>
                <a
                    href={doc.download_url || doc.url}
                    download={doc.name || true}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 border border-olive-900 bg-olive-900 px-3 text-sm font-semibold text-white hover:bg-olive-800 sm:flex-none dark:border-olive-100 dark:bg-olive-100 dark:text-olive-950 dark:hover:bg-white"
                >
                    <DownloadMark />
                    Download
                </a>
            </div>
        </li>
    );
}

function DocumentList({ documents }) {
    return (
        <ul className="space-y-2">
            {documents.map((doc, index) => (
                <DocumentRow key={doc.index ?? doc.url ?? index} doc={doc} />
            ))}
        </ul>
    );
}

function plainReasonText(value) {
    return String(value || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function looksLikeHtml(value) {
    return /<\/?[a-z][\s\S]*>/i.test(String(value || ''));
}

function AdminNotes({ value, className = '' }) {
    if (!value) {
        return null;
    }

    if (looksLikeHtml(value)) {
        return (
            <div
                className={`nn-editor text-sm leading-relaxed text-olive-800 dark:text-olive-200 ${className}`}
                dangerouslySetInnerHTML={{ __html: value }}
            />
        );
    }

    return (
        <span
            className={`whitespace-pre-wrap text-sm font-normal leading-relaxed text-olive-800 dark:text-olive-200 ${className}`}
        >
            {value}
        </span>
    );
}

function ApprovePanel({ open, form, onSubmit, onCancel }) {
    if (!open) {
        return null;
    }

    return (
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-olive-600 dark:text-olive-300">
                Approving turns on the verified blue tick for this listing.
            </p>
            <AdminTextarea
                label="Admin notes (optional)"
                value={form.data.admin_notes}
                onChange={(e) => form.setData('admin_notes', e.target.value)}
                rows={3}
                error={form.errors.admin_notes}
            />
            <AdminCheckbox
                label="Notify the listing owner"
                checked={Boolean(form.data.notify_owner)}
                onChange={(e) =>
                    form.setData('notify_owner', e.target.checked)
                }
            />
            <div className="flex flex-col gap-2">
                <AdminButton
                    type="submit"
                    disabled={form.processing}
                    className="w-full justify-center"
                >
                    {form.processing ? 'Saving…' : 'Confirm approve'}
                </AdminButton>
                <AdminButton
                    type="button"
                    variant="secondary"
                    disabled={form.processing}
                    className="w-full justify-center"
                    onClick={onCancel}
                >
                    Cancel
                </AdminButton>
            </div>
        </form>
    );
}

function RejectReasonModal({ open, form, onClose, onSubmit }) {
    const titleId = useId();
    const reasonText = plainReasonText(form.data.admin_notes);
    const canSubmit = reasonText.length > 0 && !form.processing;

    const applyPreset = (preset) => {
        form.setData('admin_notes', `<p>${preset}</p>`);
        form.clearErrors('admin_notes');
    };

    return (
        <Modal show={open} onClose={onClose} maxWidth="2xl">
            <form
                onSubmit={onSubmit}
                className="flex flex-col"
                aria-labelledby={titleId}
            >
                <div className="flex items-start justify-between gap-3 border-b border-olive-200 px-5 py-4 dark:border-olive-800">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="font-display text-lg font-semibold text-olive-950 dark:text-white"
                        >
                            Reject verification
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-olive-600 dark:text-olive-300">
                            Add a clear reason. The owner sees this if you notify
                            them, so they know what to fix before resubmitting.
                        </p>
                    </div>
                    <CloseButton onClick={onClose} size="sm" />
                </div>

                <div className="space-y-4 px-5 py-4">
                    <div>
                        <p className="text-sm text-olive-500">Common reasons</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {REJECT_REASON_PRESETS.map((preset) => {
                                const selected = reasonText === preset;
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => applyPreset(preset)}
                                        className={`min-h-11 border px-3 py-1.5 text-left text-sm font-medium transition ${
                                            selected
                                                ? 'border-olive-900 bg-olive-900 text-white dark:border-olive-100 dark:bg-olive-100 dark:text-olive-950'
                                                : 'border-olive-200 bg-white text-olive-800 hover:border-olive-400 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-100 dark:hover:border-olive-500'
                                        }`}
                                    >
                                        {preset}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <RichTextEditor
                        id="verification-reject-reason"
                        label="Reason for rejection"
                        value={form.data.admin_notes}
                        onChange={(html) => form.setData('admin_notes', html)}
                        error={form.errors.admin_notes}
                        required
                        placeholder="Explain what is missing or wrong…"
                        allowImages={false}
                        help="Owners see this note when you notify them."
                    />

                    <AdminCheckbox
                        label="Notify the listing owner"
                        checked={Boolean(form.data.notify_owner)}
                        onChange={(e) =>
                            form.setData('notify_owner', e.target.checked)
                        }
                    />
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-olive-200 bg-olive-50/70 px-5 py-4 sm:flex-row sm:justify-end dark:border-olive-800 dark:bg-olive-950/40">
                    <AdminButton
                        type="button"
                        variant="secondary"
                        disabled={form.processing}
                        onClick={onClose}
                    >
                        Cancel
                    </AdminButton>
                    <AdminButton
                        type="submit"
                        variant="danger"
                        disabled={!canSubmit}
                    >
                        {form.processing ? 'Saving…' : 'Confirm reject'}
                    </AdminButton>
                </div>
            </form>
        </Modal>
    );
}

export default function Show({ verification }) {
    const [action, setAction] = useState(null);
    const form = useForm({
        admin_notes: '',
        notify_owner: true,
    });

    const pending = verification.status === 'pending';
    const documents = verification.documents || [];
    const docsCount = documents.length;
    const rejecting = action === 'reject';
    const approving = action === 'approve';

    const startApprove = () => {
        form.setData('admin_notes', '');
        form.clearErrors();
        setAction('approve');
    };

    const startReject = () => {
        form.setData('admin_notes', '');
        form.clearErrors();
        setAction('reject');
    };

    const cancelDecision = () => {
        setAction(null);
        form.setData('admin_notes', '');
        form.clearErrors();
    };

    const submitDecision = (e) => {
        e.preventDefault();
        if (!action) return;

        if (action === 'reject' && plainReasonText(form.data.admin_notes) === '') {
            form.setError(
                'admin_notes',
                'Add a reason so the owner knows what to fix.',
            );
            return;
        }

        const routeName =
            action === 'approve'
                ? 'admin.verifications.approve'
                : 'admin.verifications.reject';
        form.post(route(routeName, verification.id), {
            preserveScroll: true,
            onSuccess: () => {
                setAction(null);
                form.setData('admin_notes', '');
            },
        });
    };

    return (
        <AdminLayout>
            <Head
                title={`Verification · ${
                    verification.listing?.title || 'Listing'
                }`}
            />

            <PageHeader
                title="Review verification"
                description="Approve only when documents clearly prove the business. Claims alone never grant the blue tick."
                actions={
                    <Link
                        href={route('admin.verifications.index')}
                        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-olive-600 hover:text-olive-950 dark:text-olive-300"
                    >
                        <BackMark />
                        All verifications
                    </Link>
                }
            />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,300px)] lg:items-start">
                <div className="flex min-w-0 flex-col gap-5">
                    <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex min-w-0 items-start gap-3">
                                {verification.listing?.image ? (
                                    <img
                                        src={verification.listing.image}
                                        alt=""
                                        className="h-16 w-16 shrink-0 object-cover ring-1 ring-olive-200 dark:ring-olive-700"
                                    />
                                ) : (
                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-olive-100 text-olive-500 ring-1 ring-olive-200 dark:bg-olive-950 dark:ring-olive-700">
                                        <FileMark className="h-5 w-5" />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="text-sm text-olive-500">
                                        Listing
                                    </p>
                                    <h2 className="mt-1 font-display text-xl font-semibold leading-snug tracking-tight text-olive-950 dark:text-olive-50">
                                        {verification.listing?.title ||
                                            'Listing removed'}
                                    </h2>
                                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                                        {verification.listing?.slug ? (
                                            <TextLink
                                                href={route(
                                                    'listings.show',
                                                    verification.listing.slug,
                                                )}
                                                external
                                            >
                                                View listing
                                            </TextLink>
                                        ) : null}
                                        {verification.listing?.slug ? (
                                            <TextLink
                                                href={route(
                                                    'admin.listings.edit',
                                                    verification.listing.slug,
                                                )}
                                            >
                                                Edit in admin
                                            </TextLink>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <StatusBadge status={verification.status} />
                                {verification.listing?.is_verified ? (
                                    <StatusBadge status="approved" />
                                ) : (
                                    <span className="inline-flex items-center border border-olive-200 bg-olive-50 px-2.5 py-1 text-xs font-semibold text-olive-700 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-200">
                                        Not verified
                                    </span>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                        <SectionHeading>Owner</SectionHeading>
                        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <Field label="Name">
                                {verification.user?.name || '—'}
                            </Field>
                            <Field label="Email">
                                {verification.user?.email ? (
                                    <a
                                        href={`mailto:${verification.user.email}`}
                                        className="break-all hover:underline"
                                    >
                                        {verification.user.email}
                                    </a>
                                ) : (
                                    '—'
                                )}
                            </Field>
                            <Field label="Proof type">
                                {verification.proof_type_label ||
                                    verification.proof_type ||
                                    '—'}
                            </Field>
                            <Field label="Submitted">
                                {formatDate(verification.created_at)}
                            </Field>
                            {verification.notes ? (
                                <div className="sm:col-span-2">
                                    <Field label="Owner notes">
                                        <span className="whitespace-pre-wrap font-normal leading-relaxed text-olive-800 dark:text-olive-200">
                                            {verification.notes}
                                        </span>
                                    </Field>
                                </div>
                            ) : null}
                        </dl>
                    </section>

                    {(verification.reviewed_at || verification.admin_notes) && (
                        <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                            <SectionHeading>Review record</SectionHeading>
                            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                                {verification.reviewed_at ? (
                                    <>
                                        <Field label="Reviewed">
                                            {formatDate(
                                                verification.reviewed_at,
                                            )}
                                        </Field>
                                        <Field label="By">
                                            {verification.reviewer?.name ||
                                                '—'}
                                        </Field>
                                    </>
                                ) : null}
                                {verification.admin_notes ? (
                                    <div className="sm:col-span-2">
                                        <Field
                                            label={
                                                verification.status ===
                                                'rejected'
                                                    ? 'Rejection reason'
                                                    : 'Admin notes'
                                            }
                                        >
                                            <AdminNotes
                                                value={verification.admin_notes}
                                            />
                                        </Field>
                                    </div>
                                ) : null}
                            </dl>
                        </section>
                    )}

                    <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                        <SectionHeading
                            aside={
                                <p className="text-sm text-olive-500">
                                    {docsCount
                                        ? `${docsCount} file${docsCount === 1 ? '' : 's'}`
                                        : 'None uploaded'}
                                </p>
                            }
                        >
                            Supporting documents
                        </SectionHeading>
                        <p className="mt-1 text-sm leading-relaxed text-olive-500">
                            Open a file in a new tab to review it. PDFs open in
                            the browser.
                        </p>

                        {docsCount ? (
                            <div className="mt-4">
                                <DocumentList documents={documents} />
                            </div>
                        ) : (
                            <p className="mt-4 text-sm text-olive-500">
                                Owner did not attach documents.
                            </p>
                        )}
                    </section>
                </div>

                <aside className="min-w-0 lg:sticky lg:top-4">
                    {pending ? (
                        <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                            <SectionHeading>Decision</SectionHeading>
                            {!approving ? (
                                <>
                                    <p className="mt-2 text-sm leading-relaxed text-olive-500">
                                        Approving turns on the verified blue
                                        tick. Reject when the documents do not
                                        prove the business.
                                    </p>
                                    <div className="mt-4 flex flex-col gap-2">
                                        <AdminButton
                                            type="button"
                                            className="w-full justify-center"
                                            onClick={startApprove}
                                        >
                                            <CheckMark />
                                            Approve
                                        </AdminButton>
                                        <AdminButton
                                            type="button"
                                            variant="secondary"
                                            className="w-full justify-center"
                                            onClick={startReject}
                                        >
                                            <RejectMark />
                                            Reject
                                        </AdminButton>
                                    </div>
                                </>
                            ) : (
                                <ApprovePanel
                                    open={approving}
                                    form={form}
                                    onSubmit={submitDecision}
                                    onCancel={cancelDecision}
                                />
                            )}
                        </section>
                    ) : (
                        <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                            <SectionHeading>Status</SectionHeading>
                            <div className="mt-3">
                                <StatusBadge status={verification.status} />
                            </div>
                            {verification.admin_notes ? (
                                <div className="mt-3">
                                    <AdminNotes
                                        value={verification.admin_notes}
                                        className="text-olive-700 dark:text-olive-200"
                                    />
                                </div>
                            ) : null}
                        </section>
                    )}
                </aside>
            </div>

            <RejectReasonModal
                open={rejecting}
                form={form}
                onClose={cancelDecision}
                onSubmit={submitDecision}
            />
        </AdminLayout>
    );
}

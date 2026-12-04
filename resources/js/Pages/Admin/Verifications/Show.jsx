import AdminLayout from '@/Layouts/AdminLayout';
import {
    AdminButton,
    AdminCheckbox,
    AdminTabs,
    AdminTextarea,
    PageHeader,
    StatusBadge,
} from '@/Components/Admin/ui';
import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';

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

function FileMark() {
    return (
        <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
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
            <dt className="text-[11px] font-medium text-olive-500">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-olive-950 dark:text-olive-50">
                {children}
            </dd>
        </div>
    );
}

function SectionLabel({ children }) {
    return (
        <h2 className="text-xs font-semibold tracking-wide text-olive-500">
            {children}
        </h2>
    );
}

function TextLink({ href, children, external = false }) {
    const className =
        'inline-flex items-center gap-1.5 text-sm font-semibold text-olive-800 underline-offset-2 hover:underline dark:text-olive-100';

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
    const kind = doc.mime || (isPdfDoc(doc) ? 'PDF' : isImageDoc(doc) ? 'Image' : null);

    return (
        <p className="truncate text-xs text-olive-500">
            {[kind, size].filter(Boolean).join(', ') || 'Supporting file'}
        </p>
    );
}

function DocumentActions({ doc }) {
    return (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
            <a
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center px-2 text-sm font-semibold text-olive-700 underline-offset-2 hover:underline dark:text-olive-200"
            >
                Open
            </a>
            <a
                href={doc.download_url || doc.url}
                download={doc.name || true}
                className="inline-flex min-h-10 items-center gap-1.5 border border-olive-300 bg-white px-3 text-sm font-semibold text-olive-900 hover:bg-olive-50 dark:border-olive-600 dark:bg-olive-950 dark:text-olive-50 dark:hover:bg-olive-900"
            >
                <DownloadMark />
                Download
            </a>
        </div>
    );
}

function DocumentRow({ doc, selected = false, onSelect }) {
    const interactive = typeof onSelect === 'function';
    const body = (
        <>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-olive-200 bg-olive-50 dark:border-olive-700 dark:bg-olive-950">
                {isImageDoc(doc) ? (
                    <img
                        src={doc.url}
                        alt=""
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <span className="text-olive-500">
                        <FileMark />
                    </span>
                )}
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-olive-950 dark:text-olive-50">
                    {doc.name || 'Document'}
                </p>
                <DocumentMeta doc={doc} />
            </div>
        </>
    );

    if (!interactive) {
        return (
            <li className="flex flex-col gap-3 border border-olive-200 bg-white p-3 dark:border-olive-700 dark:bg-olive-900 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">{body}</div>
                <DocumentActions doc={doc} />
            </li>
        );
    }

    return (
        <li>
            <button
                type="button"
                onClick={() => onSelect(doc)}
                className={`flex w-full items-center gap-3 border px-3 py-2.5 text-left transition ${
                    selected
                        ? 'border-olive-900 bg-olive-50 dark:border-olive-200 dark:bg-olive-950'
                        : 'border-olive-200 bg-white hover:border-olive-400 dark:border-olive-700 dark:bg-olive-900 dark:hover:border-olive-500'
                }`}
            >
                {body}
            </button>
        </li>
    );
}

function DocumentPreview({ doc }) {
    if (!doc) {
        return (
            <div className="flex min-h-64 items-center justify-center border border-dashed border-olive-300 bg-olive-50 px-4 text-sm text-olive-500 dark:border-olive-700 dark:bg-olive-950">
                Select a document to preview.
            </div>
        );
    }

    return (
        <div className="border border-olive-200 bg-olive-50 dark:border-olive-700 dark:bg-olive-950">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-olive-200 px-3 py-2.5 dark:border-olive-700">
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-olive-950 dark:text-olive-50">
                        {doc.name || 'Document'}
                    </p>
                    <DocumentMeta doc={doc} />
                </div>
                <DocumentActions doc={doc} />
            </div>
            <div className="flex min-h-72 items-center justify-center p-3 sm:min-h-96">
                {isImageDoc(doc) ? (
                    <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block max-h-[28rem] w-full overflow-hidden"
                    >
                        <img
                            src={doc.url}
                            alt={doc.name || 'Document preview'}
                            className="mx-auto max-h-[28rem] w-auto max-w-full object-contain"
                        />
                    </a>
                ) : isPdfDoc(doc) ? (
                    <iframe
                        title={doc.name || 'PDF preview'}
                        src={
                            doc.download_url
                                ? `${doc.download_url}${doc.download_url.includes('?') ? '&' : '?'}inline=1`
                                : doc.url
                        }
                        className="h-[28rem] w-full border-0 bg-white"
                    />
                ) : (
                    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-olive-600 dark:text-olive-300">
                        <FileMark />
                        <p className="text-sm">
                            Preview is not available for this file type. Download
                            it to review locally.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

function DecisionPanel({ pending, action, setAction, form, submitDecision }) {
    if (!pending) {
        return null;
    }

    return (
        <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
            <SectionLabel>Decision</SectionLabel>
            {!action ? (
                <div className="mt-3 flex flex-col gap-2">
                    <AdminButton
                        type="button"
                        className="w-full justify-center"
                        onClick={() => {
                            setAction('approve');
                            form.clearErrors();
                        }}
                    >
                        <CheckMark />
                        Approve verification
                    </AdminButton>
                    <AdminButton
                        type="button"
                        variant="secondary"
                        className="w-full justify-center"
                        onClick={() => {
                            setAction('reject');
                            form.clearErrors();
                        }}
                    >
                        <RejectMark />
                        Reject verification
                    </AdminButton>
                    <p className="mt-1 text-xs leading-relaxed text-olive-500">
                        Approving turns on the verified blue tick. Reject when the
                        documents do not prove the business.
                    </p>
                </div>
            ) : (
                <form onSubmit={submitDecision} className="mt-3 space-y-4">
                    <p className="text-sm text-olive-600 dark:text-olive-300">
                        {action === 'approve'
                            ? 'Approving turns on the verified blue tick for this listing.'
                            : 'Rejecting keeps the listing unverified. Share what documents are missing.'}
                    </p>
                    <AdminTextarea
                        label={
                            action === 'reject'
                                ? 'Reason for rejection'
                                : 'Admin notes (optional)'
                        }
                        value={form.data.admin_notes}
                        onChange={(e) =>
                            form.setData('admin_notes', e.target.value)
                        }
                        rows={4}
                        error={form.errors.admin_notes}
                        required={action === 'reject'}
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
                            variant={
                                action === 'reject' ? 'danger' : 'primary'
                            }
                            className="w-full justify-center"
                        >
                            {form.processing
                                ? 'Saving…'
                                : action === 'approve'
                                  ? 'Confirm approve'
                                  : 'Confirm reject'}
                        </AdminButton>
                        <AdminButton
                            type="button"
                            variant="secondary"
                            disabled={form.processing}
                            className="w-full justify-center"
                            onClick={() => setAction(null)}
                        >
                            Cancel
                        </AdminButton>
                    </div>
                </form>
            )}
        </section>
    );
}

export default function Show({ verification }) {
    const [tab, setTab] = useState('review');
    const [action, setAction] = useState(null);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const form = useForm({
        admin_notes: '',
        notify_owner: true,
    });

    const pending = verification.status === 'pending';
    const documents = verification.documents || [];
    const docsCount = documents.length;
    const selectedDoc = documents[selectedIndex] || documents[0] || null;

    useEffect(() => {
        if (selectedIndex >= docsCount) {
            setSelectedIndex(0);
        }
    }, [docsCount, selectedIndex]);

    const submitDecision = (e) => {
        e.preventDefault();
        if (!action) return;
        const routeName =
            action === 'approve'
                ? 'admin.verifications.approve'
                : 'admin.verifications.reject';
        form.post(route(routeName, verification.id), {
            preserveScroll: true,
            onSuccess: () => setAction(null),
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
                        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-olive-600 hover:text-olive-950 dark:text-olive-300"
                    >
                        <BackMark />
                        All verifications
                    </Link>
                }
            />

            <AdminTabs
                label="Verification sections"
                value={tab}
                onChange={setTab}
                items={[
                    { id: 'review', label: 'Review' },
                    {
                        id: 'documents',
                        label: 'Documents',
                        badge: docsCount > 0 ? docsCount : null,
                    },
                ]}
            />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,300px)] lg:items-start">
                <div className="min-w-0 space-y-5">
                    {tab === 'review' ? (
                        <section className="border border-olive-200 bg-white dark:border-olive-800 dark:bg-olive-900">
                            <div className="flex flex-col gap-4 border-b border-olive-200 p-4 dark:border-olive-800 sm:flex-row sm:items-start sm:justify-between sm:p-5">
                                <div className="flex min-w-0 items-start gap-3">
                                    {verification.listing?.image ? (
                                        <img
                                            src={verification.listing.image}
                                            alt=""
                                            className="h-16 w-16 shrink-0 object-cover ring-1 ring-olive-200 dark:ring-olive-700"
                                        />
                                    ) : (
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-olive-100 text-olive-500 ring-1 ring-olive-200 dark:bg-olive-950 dark:ring-olive-700">
                                            <FileMark />
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <SectionLabel>Listing</SectionLabel>
                                        <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-olive-950 dark:text-olive-50">
                                            {verification.listing?.title ||
                                                'Listing removed'}
                                        </h3>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                            {verification.listing?.slug ? (
                                                <TextLink
                                                    href={route(
                                                        'listings.show',
                                                        verification.listing
                                                            .slug,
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
                                                        verification.listing
                                                            .slug,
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

                            <div className="border-b border-olive-200 p-4 dark:border-olive-800 sm:p-5">
                                <SectionLabel>Owner</SectionLabel>
                                <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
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
                            </div>

                            {(verification.reviewed_at ||
                                verification.admin_notes) && (
                                <div className="border-b border-olive-200 p-4 dark:border-olive-800 sm:p-5">
                                    <SectionLabel>Review record</SectionLabel>
                                    <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                        {verification.reviewed_at ? (
                                            <>
                                                <Field label="Reviewed">
                                                    {formatDate(
                                                        verification.reviewed_at,
                                                    )}
                                                </Field>
                                                <Field label="By">
                                                    {verification.reviewer
                                                        ?.name || '—'}
                                                </Field>
                                            </>
                                        ) : null}
                                        {verification.admin_notes ? (
                                            <div className="sm:col-span-2">
                                                <Field label="Admin notes">
                                                    <span className="whitespace-pre-wrap font-normal text-olive-800 dark:text-olive-200">
                                                        {
                                                            verification.admin_notes
                                                        }
                                                    </span>
                                                </Field>
                                            </div>
                                        ) : null}
                                    </dl>
                                </div>
                            )}

                            <div className="p-4 sm:p-5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <SectionLabel>
                                        Supporting documents
                                    </SectionLabel>
                                    {docsCount > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() => setTab('documents')}
                                            className="text-sm font-semibold text-olive-700 underline-offset-2 hover:underline dark:text-olive-200"
                                        >
                                            Open preview
                                        </button>
                                    ) : null}
                                </div>
                                {docsCount ? (
                                    <ul className="mt-3 space-y-2">
                                        {documents.map((doc) => (
                                            <DocumentRow
                                                key={doc.index ?? doc.url}
                                                doc={doc}
                                            />
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-3 text-sm text-olive-500">
                                        Owner did not attach documents.
                                    </p>
                                )}
                            </div>
                        </section>
                    ) : null}

                    {tab === 'documents' ? (
                        <section className="border border-olive-200 bg-white p-4 dark:border-olive-800 dark:bg-olive-900 sm:p-5">
                            <div className="flex flex-wrap items-end justify-between gap-2">
                                <div>
                                    <SectionLabel>Documents</SectionLabel>
                                    <p className="mt-1 text-sm text-olive-500">
                                        {docsCount
                                            ? `${docsCount} file${docsCount === 1 ? '' : 's'} attached by the owner`
                                            : 'No documents were uploaded with this request'}
                                    </p>
                                </div>
                            </div>

                            {docsCount ? (
                                <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
                                    <ul className="space-y-2">
                                        {documents.map((doc, index) => (
                                            <DocumentRow
                                                key={doc.index ?? doc.url}
                                                doc={doc}
                                                selected={
                                                    (selectedDoc?.index ??
                                                        selectedIndex) ===
                                                    (doc.index ?? index)
                                                }
                                                onSelect={() =>
                                                    setSelectedIndex(
                                                        doc.index ?? index,
                                                    )
                                                }
                                            />
                                        ))}
                                    </ul>
                                    <DocumentPreview doc={selectedDoc} />
                                </div>
                            ) : (
                                <p className="mt-4 text-sm text-olive-500">
                                    Owner did not attach documents.
                                </p>
                            )}
                        </section>
                    ) : null}
                </div>

                <aside className="min-w-0 lg:sticky lg:top-4">
                    <DecisionPanel
                        pending={pending}
                        action={action}
                        setAction={setAction}
                        form={form}
                        submitDecision={submitDecision}
                    />
                </aside>
            </div>
        </AdminLayout>
    );
}

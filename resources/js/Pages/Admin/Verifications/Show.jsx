import AdminLayout from '@/Layouts/AdminLayout';
import {
    AdminButton,
    AdminCheckbox,
    AdminTabs,
    AdminTextarea,
    FormPanel,
    PageHeader,
    StatusBadge,
} from '@/Components/Admin/ui';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    FileText,
    XCircle,
} from '@/Components/site/LucideCompat';
import { useState } from 'react';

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

function isImageUrl(url = '', mime = '') {
    if (mime && String(mime).startsWith('image/')) {
        return true;
    }
    return /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url);
}

function Field({ label, children }) {
    return (
        <div>
            <dt className="text-xs font-medium text-olive-500">{label}</dt>
            <dd className="mt-1 text-sm font-medium text-olive-950 dark:text-olive-50">
                {children}
            </dd>
        </div>
    );
}

export default function Show({ verification }) {
    const [tab, setTab] = useState('review');
    const [action, setAction] = useState(null);
    const form = useForm({
        admin_notes: '',
        notify_owner: true,
    });

    const pending = verification.status === 'pending';
    const docsCount = verification.documents?.length || 0;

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
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive-600 hover:text-olive-950 dark:text-olive-300"
                    >
                        <ArrowLeft className="h-4 w-4" />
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

            {tab === 'review' ? (
                <div className="w-full space-y-5">
                    <FormPanel title="Listing">
                        <div className="flex items-start gap-4">
                            {verification.listing?.image ? (
                                <img
                                    src={verification.listing.image}
                                    alt=""
                                    className="h-20 w-20 rounded-xl object-cover ring-1 ring-olive-200"
                                />
                            ) : null}
                            <div className="min-w-0 flex-1">
                                <p className="font-display text-lg font-semibold text-olive-950 dark:text-olive-50">
                                    {verification.listing?.title ||
                                        'Listing removed'}
                                </p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {verification.listing?.slug ? (
                                        <a
                                            href={route(
                                                'listings.show',
                                                verification.listing.slug,
                                            )}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 rounded-full bg-olive-50 px-3 py-1.5 text-xs font-semibold text-olive-800 ring-1 ring-olive-200 dark:bg-olive-800 dark:text-olive-100 dark:ring-olive-700"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            View listing
                                        </a>
                                    ) : null}
                                    {verification.listing?.slug ? (
                                        <Link
                                            href={route(
                                                'admin.listings.edit',
                                                verification.listing.slug,
                                            )}
                                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-olive-700 ring-1 ring-olive-200 dark:text-olive-200 dark:ring-olive-700"
                                        >
                                            Edit in admin
                                        </Link>
                                    ) : null}
                                    {verification.listing?.is_verified ? (
                                        <StatusBadge status="approved" />
                                    ) : (
                                        <span className="inline-flex items-center rounded-full bg-olive-100 px-3 py-1.5 text-xs font-semibold text-olive-700 ring-1 ring-olive-200 dark:bg-olive-800 dark:text-olive-200 dark:ring-olive-700">
                                            Not verified
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </FormPanel>

                    <FormPanel title="Owner">
                        <dl className="grid gap-4 sm:grid-cols-2">
                            <Field label="Name">
                                {verification.user?.name || '—'}
                            </Field>
                            <Field label="Email">
                                {verification.user?.email ? (
                                    <a
                                        href={`mailto:${verification.user.email}`}
                                        className="hover:underline"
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
                    </FormPanel>

                    <FormPanel title="Status">
                        <dl className="grid gap-4 sm:grid-cols-2">
                            <Field label="Request">
                                <StatusBadge status={verification.status} />
                            </Field>
                            {verification.reviewed_at ? (
                                <>
                                    <Field label="Reviewed">
                                        {formatDate(verification.reviewed_at)}
                                    </Field>
                                    <Field label="By">
                                        {verification.reviewer?.name || '—'}
                                    </Field>
                                </>
                            ) : null}
                            {verification.admin_notes ? (
                                <div className="sm:col-span-2">
                                    <Field label="Admin notes">
                                        <span className="whitespace-pre-wrap font-normal text-olive-800 dark:text-olive-200">
                                            {verification.admin_notes}
                                        </span>
                                    </Field>
                                </div>
                            ) : null}
                        </dl>
                        {docsCount > 0 ? (
                            <button
                                type="button"
                                onClick={() => setTab('documents')}
                                className="mt-4 text-sm font-semibold text-earth-clay hover:text-earth-dusk dark:text-mustard"
                            >
                                View {docsCount} supporting document
                                {docsCount === 1 ? '' : 's'}
                            </button>
                        ) : null}
                    </FormPanel>
                </div>
            ) : null}

            {tab === 'documents' ? (
                <div className="w-full space-y-5">
                    <FormPanel
                        title="Supporting documents"
                        description={
                            docsCount
                                ? `${docsCount} file${docsCount === 1 ? '' : 's'} attached by the owner`
                                : 'No documents were uploaded with this request'
                        }
                    >
                        {docsCount ? (
                            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {verification.documents.map((doc) => (
                                    <li key={doc.url}>
                                        <a
                                            href={doc.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="block overflow-hidden rounded-xl border border-olive-200 bg-olive-50 transition hover:border-mustard dark:border-olive-700 dark:bg-olive-950"
                                        >
                                            <div className="aspect-[4/3] bg-olive-100 dark:bg-olive-900">
                                                {isImageUrl(doc.url, doc.mime) ? (
                                                    <img
                                                        src={doc.url}
                                                        alt=""
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full flex-col items-center justify-center gap-2 text-olive-600">
                                                        <FileText className="h-8 w-8 text-mustard" />
                                                    </div>
                                                )}
                                            </div>
                                            <p className="truncate px-2.5 py-2 text-xs font-semibold text-olive-800 dark:text-olive-200">
                                                {doc.name || 'Document'}
                                            </p>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-olive-500">
                                Owner did not attach documents.
                            </p>
                        )}
                    </FormPanel>
                </div>
            ) : null}

            {pending ? (
                <div className="mt-5 w-full">
                    <FormPanel title="Decision">
                        {!action ? (
                            <div className="flex flex-wrap gap-2">
                                <AdminButton
                                    type="button"
                                    onClick={() => {
                                        setAction('approve');
                                        form.clearErrors();
                                    }}
                                >
                                    <CheckCircle2 className="h-4 w-4" />
                                    Approve verification
                                </AdminButton>
                                <AdminButton
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                        setAction('reject');
                                        form.clearErrors();
                                    }}
                                >
                                    <XCircle className="h-4 w-4" />
                                    Reject verification
                                </AdminButton>
                            </div>
                        ) : (
                            <form
                                onSubmit={submitDecision}
                                className="space-y-4"
                            >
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
                                        form.setData(
                                            'admin_notes',
                                            e.target.value,
                                        )
                                    }
                                    rows={4}
                                    error={form.errors.admin_notes}
                                    required={action === 'reject'}
                                />
                                <AdminCheckbox
                                    label="Notify the listing owner"
                                    checked={Boolean(form.data.notify_owner)}
                                    onChange={(e) =>
                                        form.setData(
                                            'notify_owner',
                                            e.target.checked,
                                        )
                                    }
                                />
                                <div className="flex flex-wrap gap-2">
                                    <AdminButton
                                        type="submit"
                                        disabled={form.processing}
                                        variant={
                                            action === 'reject'
                                                ? 'danger'
                                                : 'primary'
                                        }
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
                                        onClick={() => setAction(null)}
                                    >
                                        Cancel
                                    </AdminButton>
                                </div>
                            </form>
                        )}
                    </FormPanel>
                </div>
            ) : null}
        </AdminLayout>
    );
}

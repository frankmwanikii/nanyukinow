import AccountLayout from '@/Layouts/AccountLayout';
import { ForwardMark, UploadMark } from '@/Components/site/Mark';
import { Head, Link, useForm } from '@inertiajs/react';
import { useRef } from 'react';

const field =
    'w-full border border-olive-900/15 bg-white px-3.5 py-3 text-sm text-olive-950 outline-none transition placeholder:text-olive-400 focus:border-mustard focus:ring-2 focus:ring-mustard/30 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-50 dark:placeholder:text-olive-500';
const labelCls =
    'mb-1.5 block text-sm font-semibold text-olive-700 dark:text-olive-300';

const ACCEPT =
    '.jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,image/jpeg,image/png,image/webp,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function formatBytes(size) {
    if (!size || Number.isNaN(Number(size))) return '';
    const bytes = Number(size);
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RequestVerification({ listing, proofTypes = [] }) {
    const fileInputRef = useRef(null);
    const form = useForm({
        proof_type: proofTypes[0]?.value || 'business_permit',
        notes: '',
        documents: [],
        confirmed: false,
    });

    const submit = (event) => {
        event.preventDefault();
        form.post(route('account.listings.verification.store', listing.slug), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const onFilesChosen = (event) => {
        const next = Array.from(event.target.files || []).slice(0, 5);
        form.setData('documents', next);
    };

    return (
        <AccountLayout title="Request verification">
            <Head title={`Verify · ${listing.title || 'Listing'}`} />

            <div className="space-y-5">
                <section className="border border-olive-900/15 bg-white dark:border-olive-800 dark:bg-olive-900">
                    <div className="border-b border-olive-900/10 px-4 py-4 sm:px-5 dark:border-olive-800">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="font-display text-base font-semibold text-olive-950 dark:text-olive-50">
                                    Request the blue tick
                                </h2>
                                <p className="mt-0.5 text-sm text-olive-600 dark:text-olive-400">
                                    Upload clear ownership or permit documents for “
                                    {listing.title || 'your listing'}”. Claiming a listing does not verify it.
                                </p>
                            </div>
                            <Link
                                href={route('account.listings.index')}
                                className="text-sm font-semibold text-olive-700 underline-offset-2 hover:underline dark:text-olive-200"
                            >
                                Back to listings
                            </Link>
                        </div>
                    </div>

                    <form onSubmit={submit} className="space-y-4 px-4 py-5 sm:px-5">
                        <div className="flex items-center gap-3 border border-olive-900/10 bg-earth-sand/40 p-3 dark:border-olive-800 dark:bg-olive-950/50">
                            <div className="h-14 w-14 shrink-0 overflow-hidden bg-olive-100 dark:bg-olive-800">
                                {listing.image_url ? (
                                    <img
                                        src={listing.image_url}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                ) : null}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-olive-950 dark:text-olive-50">
                                    {listing.title || 'Untitled'}
                                </p>
                                <p className="truncate text-xs text-olive-600 dark:text-olive-400">
                                    {listing.location || 'Nanyuki'}
                                </p>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="proof-type" className={labelCls}>
                                Proof type
                            </label>
                            <select
                                id="proof-type"
                                value={form.data.proof_type}
                                onChange={(e) =>
                                    form.setData('proof_type', e.target.value)
                                }
                                className={field}
                                required
                            >
                                {proofTypes.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            {form.errors.proof_type ? (
                                <p className="mt-1.5 text-sm text-rose-700 dark:text-rose-400">
                                    {form.errors.proof_type}
                                </p>
                            ) : null}
                        </div>

                        <div>
                            <label htmlFor="verification-notes" className={labelCls}>
                                Notes
                                <span className="ml-1 font-normal text-olive-500 dark:text-olive-400">
                                    (optional)
                                </span>
                            </label>
                            <textarea
                                id="verification-notes"
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                className={`${field} min-h-[110px] resize-y`}
                                placeholder="Anything that helps us match the documents to this listing."
                                maxLength={2000}
                            />
                            {form.errors.notes ? (
                                <p className="mt-1.5 text-sm text-rose-700 dark:text-rose-400">
                                    {form.errors.notes}
                                </p>
                            ) : null}
                        </div>

                        <div>
                            <label htmlFor="verification-documents" className={labelCls}>
                                Documents
                            </label>
                            <div className="flex flex-wrap items-center gap-3">
                                <label
                                    htmlFor="verification-documents"
                                    className="inline-flex cursor-pointer items-center gap-2 border border-olive-900/15 bg-earth-sand px-3.5 py-2.5 text-sm font-semibold text-olive-800 transition hover:border-olive-900/35 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-200"
                                >
                                    <UploadMark className="h-4 w-4" />
                                    Choose files
                                </label>
                                <input
                                    ref={fileInputRef}
                                    id="verification-documents"
                                    type="file"
                                    accept={ACCEPT}
                                    multiple
                                    className="sr-only"
                                    onChange={onFilesChosen}
                                />
                                <p className="text-sm text-olive-600 dark:text-olive-400">
                                    Up to 5 files. JPG, PNG, WebP, GIF, PDF, DOC, or DOCX. Max 8 MB each.
                                </p>
                            </div>
                            {form.data.documents.length > 0 ? (
                                <ul className="mt-3 space-y-1.5">
                                    {form.data.documents.map((file) => (
                                        <li
                                            key={`${file.name}-${file.size}`}
                                            className="text-sm text-olive-800 dark:text-olive-200"
                                        >
                                            {file.name}
                                            {file.size
                                                ? ` · ${formatBytes(file.size)}`
                                                : ''}
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                            {form.data.documents.length > 0 ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        form.setData('documents', []);
                                        if (fileInputRef.current) {
                                            fileInputRef.current.value = '';
                                        }
                                    }}
                                    className="mt-2 text-sm font-semibold text-rose-700 hover:underline dark:text-rose-400"
                                >
                                    Clear files
                                </button>
                            ) : null}
                            {form.errors.documents ? (
                                <p className="mt-1.5 text-sm text-rose-700 dark:text-rose-400">
                                    {form.errors.documents}
                                </p>
                            ) : null}
                        </div>

                        <label className="flex items-start gap-2.5 text-sm text-olive-800 dark:text-olive-200">
                            <input
                                type="checkbox"
                                checked={Boolean(form.data.confirmed)}
                                onChange={(e) =>
                                    form.setData('confirmed', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 border-olive-300 text-olive-900 focus:ring-mustard"
                            />
                            <span>
                                I confirm these documents are mine and accurately represent this listing.
                            </span>
                        </label>
                        {form.errors.confirmed ? (
                            <p className="text-sm text-rose-700 dark:text-rose-400">
                                {form.errors.confirmed}
                            </p>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-olive-900/10 pt-4 dark:border-olive-800">
                            <p className="max-w-md text-xs text-olive-500 dark:text-olive-400">
                                We review requests manually. The blue tick appears only after approval.
                            </p>
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex items-center gap-1.5 rounded-sm border border-mustard bg-mustard px-4 py-2.5 text-sm font-semibold text-earth-dusk transition hover:bg-olive-900 hover:text-white disabled:opacity-60 dark:hover:bg-olive-100 dark:hover:text-earth-dusk"
                            >
                                {form.processing
                                    ? form.progress?.percentage != null
                                        ? `Uploading ${Math.round(form.progress.percentage)}%`
                                        : 'Submitting…'
                                    : 'Submit for review'}
                                {!form.processing ? (
                                    <ForwardMark className="h-4 w-4" />
                                ) : null}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </AccountLayout>
    );
}

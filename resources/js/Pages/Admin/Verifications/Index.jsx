import AdminLayout from '@/Layouts/AdminLayout';
import {
    ActionMenu,
    AdminInput,
    AdminSelect,
    DataCard,
    DataTable,
    EmptyState,
    FilterBar,
    MediaCell,
    PageHeader,
    Pagination,
    StatusBadge,
    SummaryCard,
    Td,
    Th,
} from '@/Components/Admin/ui';
import { useConfirm } from '@/Components/ConfirmDialog';
import { Head, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ClipboardList,
    Hourglass,
    XCircle,
} from '@/Components/site/LucideCompat';
import { useEffect, useRef, useState } from 'react';

function formatDate(iso) {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString(undefined, {
            dateStyle: 'medium',
        });
    } catch {
        return '—';
    }
}

export default function Index({ verifications, filters, counts }) {
    const { confirm, dialog } = useConfirm();
    const [local, setLocal] = useState({
        q: filters.q || '',
        status: filters.status || 'pending',
        per_page: filters.per_page || 15,
    });
    const skipDebounce = useRef(true);
    const rows = verifications?.data || [];
    const total = verifications?.meta?.total ?? verifications?.total ?? rows.length;

    const pushFilters = (next) => {
        router.get(route('admin.verifications.index'), next, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    useEffect(() => {
        if (skipDebounce.current) {
            skipDebounce.current = false;
            return undefined;
        }

        const timer = setTimeout(() => {
            pushFilters(local);
        }, 350);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [local.q]);

    const setSelect = (key, value) => {
        const next = { ...local, [key]: value };
        setLocal(next);
        pushFilters(next);
    };

    const applyCardFilter = (status) => {
        const next = { ...local, status };
        setLocal(next);
        pushFilters(next);
    };

    const approveVerification = async (verification) => {
        const ok = await confirm({
            title: 'Approve verification?',
            message: `Verify “${
                verification.listing?.title || 'this listing'
            }”? The blue tick will go live.`,
            confirmLabel: 'Approve',
            tone: 'warning',
        });
        if (!ok) return;
        router.post(
            route('admin.verifications.approve', verification.id),
            { notify_owner: true },
            { preserveScroll: true },
        );
    };

    const rejectVerification = async (verification) => {
        const ok = await confirm({
            title: 'Reject verification?',
            message: `Reject verification for “${
                verification.listing?.title || 'this listing'
            }”?`,
            confirmLabel: 'Reject',
        });
        if (!ok) return;
        router.post(
            route('admin.verifications.reject', verification.id),
            {
                admin_notes: 'Rejected from verification list.',
                notify_owner: true,
            },
            { preserveScroll: true },
        );
    };

    const deleteVerification = async (verification) => {
        const approved = verification.status === 'approved';
        const ok = await confirm({
            title: 'Delete verification?',
            message: approved
                ? `Delete the verification for “${
                      verification.listing?.title || 'this listing'
                  }”? The verified mark will be removed if no other approved request remains.`
                : `Delete the verification for “${
                      verification.listing?.title || 'this listing'
                  }”? This cannot be undone.`,
            confirmLabel: 'Delete',
        });
        if (!ok) return;
        router.delete(route('admin.verifications.destroy', verification.id), {
            data: { status: local.status },
            preserveScroll: true,
        });
    };

    const emptyTitle =
        local.status === 'pending'
            ? 'No pending verifications'
            : local.status === 'approved'
              ? 'No approved verifications'
              : local.status === 'rejected'
                ? 'No rejected verifications'
                : 'No verifications found';

    const emptyDescription =
        local.status === 'pending'
            ? 'When a listing owner requests the blue tick, it will show up here for review.'
            : 'Adjust the status filter or search to find verification requests.';

    return (
        <AdminLayout>
            <Head title="Verifications" />
            {dialog}

            <PageHeader
                title="Verifications"
                description="Review document proof before awarding the verified blue tick."
            />

            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Pending"
                    value={counts?.pending ?? 0}
                    hint="Awaiting review"
                    icon={Hourglass}
                    iconTone="amber"
                    actionLabel="Review queue"
                    onAction={() => applyCardFilter('pending')}
                />
                <SummaryCard
                    title="Approved"
                    value={counts?.approved ?? 0}
                    hint="Blue tick awarded"
                    icon={CheckCircle2}
                    iconTone="mint"
                    actionLabel="View approved"
                    onAction={() => applyCardFilter('approved')}
                />
                <SummaryCard
                    title="Rejected"
                    value={counts?.rejected ?? 0}
                    hint="Declined requests"
                    icon={XCircle}
                    iconTone="rose"
                    actionLabel="View rejected"
                    onAction={() => applyCardFilter('rejected')}
                />
                <SummaryCard
                    title="All requests"
                    value={counts?.all ?? 0}
                    hint="Every submission"
                    icon={ClipboardList}
                    iconTone="slate"
                    actionLabel="View all"
                    onAction={() => applyCardFilter('all')}
                />
            </div>

            <FilterBar>
                <AdminInput
                    label="Search"
                    value={local.q}
                    onChange={(e) => setLocal({ ...local, q: e.target.value })}
                    placeholder="Owner, email, listing…"
                    className="min-w-[180px] flex-1"
                />
                <AdminSelect
                    label="Status"
                    value={local.status}
                    onChange={(e) => setSelect('status', e.target.value)}
                    className="w-[150px]"
                >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="all">All</option>
                </AdminSelect>
            </FilterBar>

            {rows.length === 0 ? (
                <EmptyState title={emptyTitle} description={emptyDescription} />
            ) : (
                <DataCard
                    title={`${total} verification${total === 1 ? '' : 's'}`}
                    footer={
                        <Pagination
                            links={verifications.links}
                            meta={verifications.meta || verifications}
                            perPage={local.per_page}
                            onPerPageChange={(n) => {
                                const next = { ...local, per_page: n };
                                setLocal(next);
                                pushFilters(next);
                            }}
                        />
                    }
                >
                    <DataTable>
                        <thead>
                            <tr>
                                <Th>Listing</Th>
                                <Th>Owner</Th>
                                <Th>Proof</Th>
                                <Th>Docs</Th>
                                <Th>Submitted</Th>
                                <Th>Status</Th>
                                <Th align="right">Action</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((verification) => {
                                const showUrl = route(
                                    'admin.verifications.show',
                                    verification.id,
                                );
                                const docs = verification.documents?.length || 0;
                                const pending = verification.status === 'pending';

                                return (
                                    <tr
                                        key={verification.id}
                                        role="link"
                                        tabIndex={0}
                                        className="cursor-pointer transition hover:bg-olive-50/80 dark:hover:bg-olive-800/40"
                                        onClick={() => router.visit(showUrl)}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                router.visit(showUrl);
                                            }
                                        }}
                                    >
                                        <Td>
                                            <MediaCell
                                                image={verification.listing?.image}
                                                title={
                                                    verification.listing?.title ||
                                                    'Listing removed'
                                                }
                                            />
                                        </Td>
                                        <Td>
                                            <p className="truncate text-sm font-medium text-olive-900 dark:text-olive-50">
                                                {verification.user?.name || '—'}
                                            </p>
                                            <p className="truncate text-xs text-olive-500 dark:text-olive-400">
                                                {verification.user?.email || ''}
                                            </p>
                                        </Td>
                                        <Td>
                                            <p className="truncate text-sm text-olive-800 dark:text-olive-100">
                                                {verification.proof_type_label ||
                                                    verification.proof_type ||
                                                    '—'}
                                            </p>
                                        </Td>
                                        <Td>
                                            <span className="tabular-nums text-sm text-olive-700 dark:text-olive-200">
                                                {docs}
                                            </span>
                                        </Td>
                                        <Td>
                                            <span className="whitespace-nowrap text-sm text-olive-600 dark:text-olive-300">
                                                {formatDate(verification.created_at)}
                                            </span>
                                        </Td>
                                        <Td>
                                            <StatusBadge status={verification.status} />
                                        </Td>
                                        <Td
                                            align="right"
                                            onClick={(e) => e.stopPropagation()}
                                            onKeyDown={(e) => e.stopPropagation()}
                                        >
                                            <ActionMenu
                                                items={[
                                                    {
                                                        label: 'Review',
                                                        href: showUrl,
                                                    },
                                                    pending
                                                        ? {
                                                              label: 'Approve',
                                                              onClick: () =>
                                                                  approveVerification(
                                                                      verification,
                                                                  ),
                                                          }
                                                        : null,
                                                    pending
                                                        ? {
                                                              label: 'Reject',
                                                              onClick: () =>
                                                                  rejectVerification(
                                                                      verification,
                                                                  ),
                                                          }
                                                        : null,
                                                    {
                                                        label: 'Delete',
                                                        danger: true,
                                                        onClick: () =>
                                                            deleteVerification(
                                                                verification,
                                                            ),
                                                    },
                                                ].filter(Boolean)}
                                            />
                                        </Td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </DataTable>
                </DataCard>
            )}
        </AdminLayout>
    );
}

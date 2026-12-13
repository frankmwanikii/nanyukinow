import AdminLayout from '@/Layouts/AdminLayout';
import {
    ActionMenu,
    AdminButton,
    AdminInput,
    AdminLink,
    AdminSelect,
    DataCard,
    DataTable,
    EmptyState,
    ExpiryCell,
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
import { Head, router, usePage } from '@inertiajs/react';
import {
    CircleCheck,
    Clock,
    Crown,
    Hourglass,
    Plus,
    Trash2,
} from '@/Components/site/LucideCompat';
import { useEffect, useMemo, useRef, useState } from 'react';

function isLockedByOther(listing, authUserId) {
    const editorId = listing.editing_by?.id;
    if (editorId == null || authUserId == null) {
        return false;
    }
    return Number(editorId) !== Number(authUserId);
}

export default function Index({
    listings,
    filters,
    categories,
    statuses,
    tiers,
    tierOptions = [],
    owners = [],
    stats = {},
}) {
    const { confirm, dialog } = useConfirm();
    const authUserId = usePage().props.auth?.user?.id;
    const [selected, setSelected] = useState([]);
    const [assignUserId, setAssignUserId] = useState('');
    const [targetTier, setTargetTier] = useState('');
    const [ownerQuery, setOwnerQuery] = useState('');
    const [local, setLocal] = useState({
        q: filters.q || '',
        status: filters.status || '',
        tier: filters.tier || '',
        category_id: filters.category_id || '',
        expiry: filters.expiry || '',
        sort: filters.sort || 'updated_at',
        direction: filters.direction || 'desc',
        per_page: filters.per_page || 15,
    });
    const skipDebounce = useRef(true);

    const filteredOwners = useMemo(() => {
        const needle = ownerQuery.trim().toLowerCase();
        if (!needle) return owners;
        return owners.filter((owner) => {
            const haystack = `${owner.name || ''} ${owner.email || ''}`.toLowerCase();
            return haystack.includes(needle);
        });
    }, [owners, ownerQuery]);

    const listingTotal =
        listings.meta?.total ?? listings.total ?? listings.data.length;

    const selectableIds = useMemo(
        () =>
            listings.data
                .filter((listing) => !isLockedByOther(listing, authUserId))
                .map((listing) => listing.id),
        [listings.data, authUserId],
    );
    const allSelected =
        selectableIds.length > 0 && selectableIds.every((id) => selected.includes(id));

    const applyCardFilter = (partial) => {
        const next = {
            ...local,
            status: '',
            tier: '',
            expiry: '',
            ...partial,
        };
        setLocal(next);
        pushFilters(next);
    };

    const pushFilters = (next) => {
        router.get(route('admin.listings.index'), next, {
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
        // Debounce search typing only; selects call pushFilters immediately.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [local.q]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            router.reload({
                only: ['listings'],
                preserveScroll: true,
                preserveState: true,
            });
        }, 45000);

        return () => window.clearInterval(timer);
    }, []);

    // #region agent log
    useEffect(() => {
        const titleTotal = listingTotal;
        const resolvedTotal = listings.meta?.total ?? listings.total ?? listings.data.length;
        fetch('http://localhost:7903/ingest/91b92134-62bc-40bd-b282-1bd64592d05d', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Debug-Session-Id': 'e536ff',
            },
            body: JSON.stringify({
                sessionId: 'e536ff',
                runId: 'post-fix',
                hypothesisId: 'A,D,E',
                location: 'Admin/Listings/Index.jsx:listings-props',
                message: 'Client listings props vs displayed total',
                data: {
                    titleTotal,
                    resolvedTotal,
                    metaTotal: listings.meta?.total ?? null,
                    flatTotal: listings.total ?? null,
                    dataLength: listings.data?.length ?? null,
                    currentPage: listings.meta?.current_page ?? listings.current_page ?? null,
                    lastPage: listings.meta?.last_page ?? listings.last_page ?? null,
                    hasMeta: Boolean(listings.meta),
                    listingKeys: Object.keys(listings || {}),
                    filters: local,
                    viewportWidth: window.innerWidth,
                    href: window.location.href,
                    statusesOnPage: (listings.data || []).reduce((acc, row) => {
                        acc[row.status] = (acc[row.status] || 0) + 1;
                        return acc;
                    }, {}),
                },
                timestamp: Date.now(),
            }),
        }).catch(() => {});
    }, [listings, local, listingTotal]);
    // #endregion

    const setSelect = (key, value) => {
        const next = { ...local, [key]: value };
        setLocal(next);
        pushFilters(next);
    };

    const toggleSort = (column) => {
        const next = {
            ...local,
            sort: column,
            direction: local.sort === column && local.direction === 'asc' ? 'desc' : 'asc',
        };
        setLocal(next);
        pushFilters(next);
    };

    const toggleOne = (id) => {
        const listing = listings.data.find((row) => row.id === id);
        if (listing && isLockedByOther(listing, authUserId)) {
            return;
        }
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const toggleAll = () => {
        setSelected(allSelected ? [] : selectableIds);
    };

    useEffect(() => {
        setSelected((prev) =>
            prev.filter((id) => {
                const listing = listings.data.find((row) => row.id === id);
                if (!listing) {
                    return true;
                }
                return !isLockedByOther(listing, authUserId);
            }),
        );
    }, [listings.data, authUserId]);

    const runBulk = async (action, extra = {}) => {
        if (!selected.length) return;
        if (action === 'delete') {
            const ok = await confirm({
                title: 'Delete listings?',
                message: `Delete ${selected.length} selected listing${selected.length === 1 ? '' : 's'}? This cannot be undone.`,
                confirmLabel: 'Delete',
            });
            if (!ok) return;
        }
        if (action === 'assign') {
            if (!assignUserId) return;
            const owner = owners.find(
                (row) => String(row.id) === String(assignUserId),
            );
            const ok = await confirm({
                title: 'Assign listings?',
                message: `Assign ${selected.length} selected listing${selected.length === 1 ? '' : 's'} to ${owner?.name || 'this member'}?`,
                confirmLabel: 'Assign',
            });
            if (!ok) return;
        }
        if (action === 'tier') {
            if (!targetTier) return;
            const tierLabel =
                tierOptions.find((option) => option.value === targetTier)?.label || targetTier;
            const ok = await confirm({
                title: 'Change tier?',
                message: `Move ${selected.length} selected listing${selected.length === 1 ? '' : 's'} to ${tierLabel}? Promoted listings stay promoted.`,
                confirmLabel: `Move to ${tierLabel}`,
            });
            if (!ok) return;
        }
        router.post(
            route('admin.listings.bulk'),
            { ids: selected, action, ...extra },
            {
                onSuccess: () => {
                    setSelected([]);
                    if (action === 'assign') {
                        setAssignUserId('');
                        setOwnerQuery('');
                    }
                    if (action === 'tier') {
                        setTargetTier('');
                    }
                },
            },
        );
    };

    const assignSelected = () => {
        runBulk('assign', { user_id: Number(assignUserId) });
    };

    return (
        <AdminLayout>
            <Head title="Admin listings" />
            {dialog}

            <PageHeader
                title="Listings"
                actions={
                    <AdminLink href={route('admin.listings.create')}>
                        <Plus className="h-4 w-4" />
                        New listing
                    </AdminLink>
                }
            />

            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Published"
                    value={stats.published ?? 0}
                    hint="Live on the site"
                    icon={CircleCheck}
                    iconTone="mint"
                    actionLabel="View published"
                    onAction={() => applyCardFilter({ status: 'published' })}
                />
                <SummaryCard
                    title="Premium"
                    value={stats.premium ?? 0}
                    hint="Premium plan listings"
                    icon={Crown}
                    iconTone="mustard"
                    actionLabel="View premium"
                    onAction={() => applyCardFilter({ tier: 'premium' })}
                />
                <SummaryCard
                    title="Pending review"
                    value={stats.pending ?? 0}
                    hint="Awaiting approval"
                    icon={Hourglass}
                    iconTone="amber"
                    actionLabel="Review queue"
                    onAction={() => applyCardFilter({ status: 'pending' })}
                />
                <SummaryCard
                    title="Expiring soon"
                    value={stats.expiring_soon ?? 0}
                    hint="Within the next 14 days"
                    icon={Clock}
                    iconTone="rose"
                    actionLabel="View expiring"
                    onAction={() => applyCardFilter({ expiry: 'soon' })}
                />
            </div>

            <FilterBar>
                <AdminInput
                    label="Search"
                    value={local.q}
                    onChange={(e) => setLocal({ ...local, q: e.target.value })}
                    placeholder="Title, location, phone…"
                    className="min-w-[180px] flex-1"
                />
                <AdminSelect
                    label="Status"
                    value={local.status}
                    onChange={(e) => setSelect('status', e.target.value)}
                    className="w-[140px]"
                >
                    <option value="">All</option>
                    {statuses.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </AdminSelect>
                <AdminSelect
                    label="Tier"
                    value={local.tier}
                    onChange={(e) => setSelect('tier', e.target.value)}
                    className="w-[130px]"
                >
                    <option value="">All</option>
                    {tiers.map((t) => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </AdminSelect>
                <AdminSelect
                    label="Category"
                    value={local.category_id}
                    onChange={(e) => setSelect('category_id', e.target.value)}
                    className="w-[150px]"
                >
                    <option value="">All</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </AdminSelect>
                <AdminSelect
                    label="Expiry"
                    value={local.expiry}
                    onChange={(e) => setSelect('expiry', e.target.value)}
                    className="w-[150px]"
                >
                    <option value="">Any</option>
                    <option value="soon">Soon (14d)</option>
                    <option value="expired">Expired</option>
                    <option value="none">No expiry</option>
                </AdminSelect>
            </FilterBar>

            {selected.length > 0 && (
                <div className="sticky top-0 z-20 -mx-4 mb-3 border-b border-olive-200 bg-olive-50/95 px-4 py-2.5 backdrop-blur-sm sm:-mx-6 sm:px-6 dark:border-olive-800 dark:bg-olive-950/95">
                    <div className="space-y-2 border border-olive-200 bg-white px-3 py-2.5 text-sm dark:border-olive-700 dark:bg-olive-900">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-olive-800 dark:text-olive-100">
                                {selected.length} selected
                            </span>
                            <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => runBulk('publish')}
                            >
                                Publish
                            </AdminButton>
                            <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => runBulk('unpublish')}
                            >
                                Unpublish
                            </AdminButton>
                            <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => runBulk('feature')}
                            >
                                Feature
                            </AdminButton>
                            <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => runBulk('promote')}
                            >
                                Promote
                            </AdminButton>
                            <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => runBulk('unpromote')}
                            >
                                Unpromote
                            </AdminButton>
                            <AdminButton
                                size="sm"
                                variant="secondary"
                                onClick={() => runBulk('archive')}
                            >
                                Archive
                            </AdminButton>
                            <AdminButton
                                size="sm"
                                variant="danger"
                                onClick={() => runBulk('delete')}
                            >
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                            </AdminButton>
                        </div>
                        <div className="flex flex-col gap-2 border-t border-olive-100 pt-2 sm:flex-row sm:flex-wrap sm:items-end dark:border-olive-800">
                            <AdminInput
                                label="Find member"
                                value={ownerQuery}
                                onChange={(e) => setOwnerQuery(e.target.value)}
                                placeholder="Name or email…"
                                className="min-w-[160px] flex-1 sm:max-w-[220px]"
                            />
                            <AdminSelect
                                label="Assign owner"
                                value={assignUserId}
                                onChange={(e) => setAssignUserId(e.target.value)}
                                className="min-w-[200px] flex-1 sm:max-w-xs"
                            >
                                <option value="">Choose member…</option>
                                {filteredOwners.map((owner) => (
                                    <option key={owner.id} value={owner.id}>
                                        {owner.name}
                                        {owner.email ? ` (${owner.email})` : ''}
                                    </option>
                                ))}
                            </AdminSelect>
                            <AdminButton
                                size="sm"
                                onClick={assignSelected}
                                disabled={!assignUserId}
                                className="sm:mb-0.5"
                            >
                                Assign to member
                            </AdminButton>
                        </div>
                        <div className="flex flex-col gap-2 border-t border-olive-100 pt-2 sm:flex-row sm:flex-wrap sm:items-end dark:border-olive-800">
                            <AdminSelect
                                label="Change tier"
                                value={targetTier}
                                onChange={(e) => setTargetTier(e.target.value)}
                                className="min-w-[160px] flex-1 sm:max-w-[220px]"
                            >
                                <option value="">Choose tier…</option>
                                {tierOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </AdminSelect>
                            <AdminButton
                                size="sm"
                                onClick={() => runBulk('tier', { tier: targetTier })}
                                disabled={!targetTier}
                                className="sm:mb-0.5"
                            >
                                Move to tier
                            </AdminButton>
                        </div>
                    </div>
                </div>
            )}

            {listings.data.length === 0 ? (
                <EmptyState
                    title="No listings match"
                    description="Adjust filters or create a new listing for the directory."
                    action={
                        <AdminLink href={route('admin.listings.create')}>
                            Create listing
                        </AdminLink>
                    }
                />
            ) : (
                <DataCard
                    title={`${listingTotal} listings`}
                    footer={
                        <Pagination
                            links={listings.links}
                            meta={listings.meta || listings}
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
                                <Th className="w-10">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        disabled={selectableIds.length === 0}
                                        onChange={toggleAll}
                                        className="h-3.5 w-3.5 rounded border-olive-300 text-olive-800 disabled:cursor-not-allowed disabled:opacity-40"
                                    />
                                </Th>
                                <Th
                                    sortable
                                    sorted={local.sort === 'title'}
                                    direction={local.direction}
                                    onSort={() => toggleSort('title')}
                                >
                                    Listing
                                </Th>
                                <Th>Category</Th>
                                <Th
                                    sortable
                                    sorted={local.sort === 'status'}
                                    direction={local.direction}
                                    onSort={() => toggleSort('status')}
                                >
                                    Status
                                </Th>
                                <Th
                                    sortable
                                    sorted={local.sort === 'tier'}
                                    direction={local.direction}
                                    onSort={() => toggleSort('tier')}
                                >
                                    Tier
                                </Th>
                                <Th
                                    sortable
                                    sorted={local.sort === 'priority'}
                                    direction={local.direction}
                                    onSort={() => toggleSort('priority')}
                                    align="center"
                                >
                                    Priority
                                </Th>
                                <Th
                                    sortable
                                    sorted={local.sort === 'expires_at'}
                                    direction={local.direction}
                                    onSort={() => toggleSort('expires_at')}
                                >
                                    Expires
                                </Th>
                                <Th
                                    sortable
                                    sorted={local.sort === 'updated_at'}
                                    direction={local.direction}
                                    onSort={() => toggleSort('updated_at')}
                                >
                                    Updated
                                </Th>
                                <Th align="right">Action</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {listings.data.map((listing) => {
                                const isSelected = selected.includes(listing.id);
                                const lockedByOther = isLockedByOther(listing, authUserId);
                                const editUrl = route('admin.listings.edit', listing.slug || listing.id);
                                const openEdit = () => {
                                    if (lockedByOther) {
                                        return;
                                    }
                                    router.visit(editUrl);
                                };
                                return (
                                    <tr
                                        key={listing.id}
                                        role={lockedByOther ? undefined : 'link'}
                                        tabIndex={lockedByOther ? undefined : 0}
                                        aria-disabled={lockedByOther ? true : undefined}
                                        title={
                                            listing.editing_by?.name
                                                ? lockedByOther
                                                    ? `Locked while ${listing.editing_by.name} is editing`
                                                    : `Editing: ${listing.editing_by.name}`
                                                : undefined
                                        }
                                        onClick={openEdit}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                openEdit();
                                            }
                                        }}
                                        className={`group transition ${
                                            lockedByOther
                                                ? 'cursor-not-allowed bg-olive-50/40 opacity-70 dark:bg-olive-900/20'
                                                : 'cursor-pointer hover:bg-olive-50/80 dark:hover:bg-olive-800/40'
                                        } ${
                                            isSelected
                                                ? 'is-selected ring-1 ring-inset ring-olive-900/15 dark:ring-mustard/30'
                                                : ''
                                        }`}
                                    >
                                        <Td
                                            onClick={(e) => e.stopPropagation()}
                                            onKeyDown={(e) => e.stopPropagation()}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                disabled={lockedByOther}
                                                onChange={() => toggleOne(listing.id)}
                                                className="h-3.5 w-3.5 rounded border-olive-300 text-olive-800 disabled:cursor-not-allowed disabled:opacity-40"
                                                aria-label={`Select ${listing.title}`}
                                            />
                                        </Td>
                                        <Td>
                                            <div className="min-w-0">
                                                <MediaCell
                                                    image={
                                                        listing.categoryKey === 'events'
                                                            ? listing.eventPoster
                                                              || listing.image
                                                              || listing.image_url
                                                              || listing.logo
                                                            : listing.image
                                                              || listing.image_url
                                                              || listing.logo
                                                    }
                                                    title={listing.title}
                                                />
                                                {listing.editing_by?.name ? (
                                                    <p className="mt-1.5 hidden text-xs font-medium text-amber-800 group-hover:block group-focus-within:block dark:text-amber-200">
                                                        Editing: {listing.editing_by.name}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </Td>
                                        <Td>
                                            <span className="text-sm text-olive-600 dark:text-olive-300">
                                                {listing.category || '—'}
                                            </span>
                                        </Td>
                                        <Td><StatusBadge status={listing.status} /></Td>
                                        <Td><StatusBadge status={listing.tier} /></Td>
                                        <Td align="center">
                                            <span className="tabular-nums text-sm text-olive-700 dark:text-olive-200">
                                                {listing.priority ?? 0}
                                            </span>
                                        </Td>
                                        <Td>
                                            <ExpiryCell
                                                expiresAt={listing.expires_at}
                                                label={listing.expiry_label}
                                                isExpired={listing.is_expired}
                                            />
                                        </Td>
                                        <Td>
                                            <span className="text-sm text-olive-500 dark:text-olive-400">
                                                {listing.updated_at
                                                    ? new Date(listing.updated_at).toLocaleDateString()
                                                    : '—'}
                                            </span>
                                        </Td>
                                        <Td
                                            align="right"
                                            onClick={(e) => e.stopPropagation()}
                                            onKeyDown={(e) => e.stopPropagation()}
                                        >
                                            <ActionMenu
                                                disabled={lockedByOther}
                                                items={[
                                                    {
                                                        label: 'Edit',
                                                        href: editUrl,
                                                    },
                                                    {
                                                        label:
                                                            listing.status === 'published' &&
                                                            listing.is_published
                                                                ? 'View'
                                                                : 'Preview',
                                                        href: route('listings.show', listing.slug),
                                                        external: true,
                                                    },
                                                    listing.status === 'pending'
                                                        ? {
                                                              label: 'Approve',
                                                              onClick: async () => {
                                                                  const ok = await confirm({
                                                                      title: 'Approve listing?',
                                                                      message: `Publish “${listing.title || 'Untitled'}”? It will go live on the site.`,
                                                                      confirmLabel: 'Approve',
                                                                  });
                                                                  if (!ok) return;
                                                                  router.post(
                                                                      route(
                                                                          'admin.listings.approve',
                                                                          listing.slug || listing.id,
                                                                      ),
                                                                      {},
                                                                      { preserveScroll: true },
                                                                  );
                                                              },
                                                          }
                                                        : null,
                                                    {
                                                        label: 'Delete',
                                                        danger: true,
                                                        onClick: async () => {
                                                            const ok = await confirm({
                                                                title: 'Delete listing?',
                                                                message: `Delete “${listing.title || 'Untitled'}”? This cannot be undone.`,
                                                                confirmLabel: 'Delete',
                                                            });
                                                            if (!ok) return;
                                                            router.delete(
                                                                route(
                                                                    'admin.listings.destroy',
                                                                    listing.slug || listing.id,
                                                                ),
                                                            );
                                                        },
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

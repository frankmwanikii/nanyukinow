import AdminLayout from '@/Layouts/AdminLayout';
import {
    ActionMenu,
    AdminInput,
    AdminLink,
    AdminSelect,
    DataCard,
    DataTable,
    EmptyState,
    FilterBar,
    MediaCell,
    PageHeader,
    Pagination,
    StatusBadge,
    Td,
    Th,
} from '@/Components/Admin/ui';
import { useConfirm } from '@/Components/ConfirmDialog';
import { Head, router } from '@inertiajs/react';
import { Plus } from '@/Components/site/LucideCompat';
import { useEffect, useRef, useState } from 'react';

function formatKes(amount) {
    return `KES ${Number(amount || 0).toLocaleString('en-KE')}`;
}

export default function Index({ products, categories = [], filters }) {
    const { confirm, dialog } = useConfirm();
    const [q, setQ] = useState(filters.q || '');
    const [status, setStatus] = useState(filters.status || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [perPage, setPerPage] = useState(filters.per_page || 15);
    const skipDebounce = useRef(true);

    const pushFilters = (next) => {
        router.get(route('admin.merch.index'), next, {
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
            pushFilters({
                q,
                status,
                category_id: categoryId,
                per_page: perPage,
            });
        }, 350);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    return (
        <AdminLayout>
            <Head title="Admin merch" />
            {dialog}

            <PageHeader
                title="Merch"
                description="Products for the public Merch shop."
                actions={
                    <div className="flex flex-wrap gap-2">
                        <AdminLink
                            href={route('admin.merch-categories.index')}
                            variant="secondary"
                        >
                            Categories
                        </AdminLink>
                        <AdminLink href={route('admin.merch.create')}>
                            <Plus className="h-4 w-4" />
                            New product
                        </AdminLink>
                    </div>
                }
            />

            <FilterBar>
                <AdminInput
                    label="Search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="min-w-[200px] flex-1"
                    placeholder="Search products…"
                />
                <AdminSelect
                    label="Status"
                    value={status}
                    onChange={(e) => {
                        const next = e.target.value;
                        setStatus(next);
                        pushFilters({
                            q,
                            status: next,
                            category_id: categoryId,
                            per_page: perPage,
                        });
                    }}
                    className="w-40"
                >
                    <option value="">All statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                </AdminSelect>
                <AdminSelect
                    label="Category"
                    value={categoryId}
                    onChange={(e) => {
                        const next = e.target.value;
                        setCategoryId(next);
                        pushFilters({
                            q,
                            status,
                            category_id: next,
                            per_page: perPage,
                        });
                    }}
                    className="min-w-[10rem]"
                >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </AdminSelect>
            </FilterBar>

            {products.data.length === 0 ? (
                <EmptyState
                    title="No merch yet"
                    description="Add apparel, bags, and marks for the Merch shop."
                    action={
                        <AdminLink href={route('admin.merch.create')}>
                            Add a product
                        </AdminLink>
                    }
                />
            ) : (
                <DataCard
                    title={`${products.meta?.total ?? products.data.length} products`}
                    footer={
                        <Pagination
                            links={products.links}
                            meta={products.meta || products}
                            perPage={perPage}
                            onPerPageChange={(n) => {
                                setPerPage(n);
                                pushFilters({
                                    q,
                                    status,
                                    category_id: categoryId,
                                    per_page: n,
                                });
                            }}
                        />
                    }
                >
                    <DataTable>
                        <thead>
                            <tr>
                                <Th>Product</Th>
                                <Th>Category</Th>
                                <Th>Price</Th>
                                <Th>Stock</Th>
                                <Th>Status</Th>
                                <Th align="right">Action</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.data.map((product) => (
                                <tr key={product.id}>
                                    <Td>
                                        <MediaCell
                                            image={product.image_url}
                                            title={product.name}
                                            subtitle={
                                                product.is_featured
                                                    ? `${product.slug} · Featured`
                                                    : product.slug
                                            }
                                            href={route(
                                                'admin.merch.edit',
                                                product.id,
                                            )}
                                        />
                                    </Td>
                                    <Td>
                                        <span className="text-sm text-olive-600 dark:text-olive-300">
                                            {product.category || '—'}
                                        </span>
                                    </Td>
                                    <Td>
                                        <span className="text-sm tabular-nums text-olive-800 dark:text-olive-200">
                                            {formatKes(product.price)}
                                        </span>
                                    </Td>
                                    <Td>
                                        <span className="text-sm capitalize text-olive-600 dark:text-olive-300">
                                            {String(product.stock_status || '')
                                                .replaceAll('_', ' ')}
                                        </span>
                                    </Td>
                                    <Td>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <StatusBadge
                                                status={
                                                    product.is_published
                                                        ? 'published'
                                                        : 'draft'
                                                }
                                            />
                                            {product.is_featured ? (
                                                <span className="inline-flex rounded-full bg-mustard/25 px-2 py-0.5 text-[0.65rem] font-semibold text-olive-900 dark:text-mustard">
                                                    Featured
                                                </span>
                                            ) : null}
                                        </div>
                                    </Td>
                                    <Td align="right">
                                        <ActionMenu
                                            items={[
                                                {
                                                    label: 'Edit',
                                                    href: route(
                                                        'admin.merch.edit',
                                                        product.id,
                                                    ),
                                                },
                                                {
                                                    label: 'View',
                                                    href: route(
                                                        'merch.show',
                                                        product.slug,
                                                    ),
                                                    external: true,
                                                },
                                                {
                                                    label: 'Delete',
                                                    danger: true,
                                                    onClick: async () => {
                                                        const ok =
                                                            await confirm({
                                                                title: 'Delete product?',
                                                                message: `Delete “${product.name}”? This cannot be undone.`,
                                                                confirmLabel:
                                                                    'Delete',
                                                            });
                                                        if (!ok) return;
                                                        router.delete(
                                                            route(
                                                                'admin.merch.destroy',
                                                                product.id,
                                                            ),
                                                        );
                                                    },
                                                },
                                            ]}
                                        />
                                    </Td>
                                </tr>
                            ))}
                        </tbody>
                    </DataTable>
                </DataCard>
            )}
        </AdminLayout>
    );
}

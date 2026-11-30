import AdminLayout from '@/Layouts/AdminLayout';
import { AnalyticsTrafficChart } from '@/Components/Admin/charts';
import {
    DataCard,
    PageHeader,
    StatCard,
} from '@/Components/Admin/ui';
import { useAdminTheme } from '@/hooks/useAdminTheme';
import { Head } from '@inertiajs/react';

function formatDuration(seconds) {
    const total = Number(seconds || 0);
    const minutes = Math.floor(total / 60);
    const remainder = total % 60;

    return minutes > 0 ? `${minutes}m ${remainder}s` : `${remainder}s`;
}

function Breakdown({ rows, emptyLabel = 'No data yet.' }) {
    if (!Array.isArray(rows) || rows.length === 0) {
        return (
            <p className="px-4 py-8 text-center text-sm text-olive-400">
                {emptyLabel}
            </p>
        );
    }

    return (
        <div className="divide-y divide-olive-900/10 dark:divide-white/10">
            {rows.map((row) => (
                <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                    <span className="min-w-0 truncate text-olive-800 dark:text-olive-100">
                        {row.label || 'Unknown'}
                    </span>
                    <span className="shrink-0 text-olive-500 dark:text-olive-300">
                        {Number(row.visitors || 0).toLocaleString()} visitors
                    </span>
                </div>
            ))}
        </div>
    );
}

export default function Analytics(props) {
    return (
        <AdminLayout>
            <AnalyticsContent {...props} />
        </AdminLayout>
    );
}

function AnalyticsContent({ analytics }) {
    const configured = analytics?.configured === true;
    const summary = analytics?.summary || {};
    const traffic = Array.isArray(analytics?.traffic) ? analytics.traffic : [];
    const { isDark } = useAdminTheme();

    return (
        <>
            <Head title="Analytics" />
            <PageHeader
                title="Analytics"
                description="Understand who visits Nanyuki Now and which pages and listings they use."
            />

            {!configured ? (
                <DataCard title="Connect Plausible Analytics">
                    <div className="space-y-3 px-4 py-5 text-sm text-olive-700 dark:text-olive-200">
                        <p>
                            Add <code>PLAUSIBLE_DOMAIN</code> and{' '}
                            <code>PLAUSIBLE_API_KEY</code> to the production
                            environment, then clear the application cache.
                        </p>
                        <p>
                            The public site will begin collecting privacy-friendly
                            page views after the Plausible site is configured.
                        </p>
                    </div>
                </DataCard>
            ) : analytics?.error ? (
                <DataCard title="Analytics unavailable">
                    <p className="px-4 py-5 text-sm text-rose-700 dark:text-rose-300">
                        {analytics.error}
                    </p>
                </DataCard>
            ) : (
                <>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                        <StatCard
                            label="Unique visitors"
                            value={Number(summary.visitors || 0).toLocaleString()}
                            hint="Last 30 days"
                        />
                        <StatCard
                            label="Total visits"
                            value={Number(summary.visits || 0).toLocaleString()}
                            hint="Last 30 days"
                        />
                        <StatCard
                            label="Total pageviews"
                            value={Number(summary.pageviews || 0).toLocaleString()}
                            hint="Last 30 days"
                        />
                        <StatCard
                            label="Views per visit"
                            value={Number(summary.views_per_visit || 0).toFixed(2)}
                            hint="Last 30 days"
                        />
                        <StatCard
                            label="Bounce rate"
                            value={`${Number(summary.bounce_rate || 0).toFixed(1)}%`}
                            hint="Last 30 days"
                        />
                        <StatCard
                            label="Visit duration"
                            value={formatDuration(summary.visit_duration)}
                            hint="Average · Last 30 days"
                        />
                    </div>

                    <div className="mt-4">
                        <DataCard title="Traffic over the last 30 days">
                            {traffic.length > 0 ? (
                                <AnalyticsTrafficChart
                                    data={traffic}
                                    isDark={isDark}
                                />
                            ) : (
                                <p className="px-4 py-10 text-center text-sm text-olive-400">
                                    No traffic data yet.
                                </p>
                            )}
                        </DataCard>
                    </div>

                    <div className="mt-4 grid gap-4 xl:grid-cols-2">
                        <DataCard title="Visitors by country">
                            <Breakdown rows={analytics.countries} />
                        </DataCard>
                        <DataCard title="Visitors by device">
                            <Breakdown rows={analytics.devices} />
                        </DataCard>
                        <DataCard title="Most visited pages">
                            <Breakdown rows={analytics.pages} />
                        </DataCard>
                        <DataCard title="Most visited listings">
                            <Breakdown
                                rows={analytics.listings}
                                emptyLabel="Listing page data will appear after visitors arrive."
                            />
                        </DataCard>
                        <DataCard title="Traffic sources">
                            <Breakdown rows={analytics.sources} />
                        </DataCard>
                    </div>
                </>
            )}
        </>
    );
}

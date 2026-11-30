<?php

namespace App\Support;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

class PlausibleAnalytics
{
    /**
     * @return array<string, mixed>
     */
    public function dashboard(): array
    {
        $today = now('Africa/Nairobi');
        $dateRange = [
            $today->copy()->subDays(29)->toDateString(),
            $today->toDateString(),
        ];

        $summary = $this->query([
            'metrics' => [
                'visitors',
                'visits',
                'pageviews',
                'bounce_rate',
                'visit_duration',
            ],
            'date_range' => $dateRange,
        ]);

        return [
            'summary' => $this->metrics($summary),
            'traffic' => $this->timeSeries($dateRange),
            'countries' => $this->breakdown('visit:country_name', $dateRange),
            'devices' => $this->breakdown('visit:device', $dateRange),
            'pages' => $this->breakdown('event:page', $dateRange, [
                ['contains', 'event:page', ['/']],
            ]),
            'listings' => $this->breakdown('event:page', $dateRange, [
                ['contains', 'event:page', ['/listings/']],
            ]),
            'sources' => $this->breakdown('visit:source', $dateRange),
            'configured' => true,
        ];
    }

    public function isConfigured(): bool
    {
        return filled(config('services.plausible.domain'))
            && filled(config('services.plausible.api_key'));
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     */
    private function query(array $query): array
    {
        $response = $this->client()->post('', [
            'site_id' => config('services.plausible.domain'),
            ...$query,
        ]);

        return $response->json();
    }

    /**
     * @param  array{string, string}  $dateRange
     * @return list<array{label: string, visitors: int, pageviews: int}>
     */
    private function timeSeries(array $dateRange): array
    {
        $payload = $this->query([
            'date_range' => $dateRange,
            'dimensions' => ['time:day'],
            'metrics' => ['visitors', 'pageviews'],
            'include' => ['time_labels' => true],
        ]);

        $rows = collect($payload['results'] ?? [])
            ->filter(fn (mixed $row): bool => is_array($row))
            ->mapWithKeys(function (array $row): array {
                $dimensions = $row['dimensions'] ?? [];
                $date = (string) ($dimensions[0] ?? '');

                if ($date === '') {
                    return [];
                }

                $metrics = $row['metrics'] ?? [];

                return [
                    $date => [
                        'visitors' => (int) ($metrics[0] ?? 0),
                        'pageviews' => (int) ($metrics[1] ?? 0),
                    ],
                ];
            });

        $labels = $payload['meta']['time_labels'] ?? $rows->keys()->all();

        return collect($labels)
            ->filter(fn (mixed $label): bool => is_string($label) && $label !== '')
            ->map(function (string $label) use ($rows): array {
                $metrics = $rows->get($label, []);

                return [
                    'label' => $label,
                    'visitors' => $metrics['visitors'] ?? 0,
                    'pageviews' => $metrics['pageviews'] ?? 0,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * @param  array{string, string}  $dateRange
     * @param  list<array<int, mixed>>  $filters
     * @return list<array<string, mixed>>
     */
    private function breakdown(string $dimension, array $dateRange, array $filters = []): array
    {
        $payload = $this->query([
            'date_range' => $dateRange,
            'dimensions' => [$dimension],
            'metrics' => ['visitors', 'pageviews'],
            'pagination' => ['limit' => 10],
            'filters' => $filters,
        ]);

        return collect($payload['results'] ?? [])
            ->filter(fn (mixed $row): bool => is_array($row))
            ->map(function (array $row): array {
                $dimensions = $row['dimensions'] ?? [];
                $metrics = $row['metrics'] ?? [];

                return [
                    'label' => (string) ($dimensions[0] ?? 'Unknown'),
                    'visitors' => (int) ($metrics[0] ?? 0),
                    'pageviews' => (int) ($metrics[1] ?? 0),
                ];
            })
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, int|float>
     */
    private function metrics(array $payload): array
    {
        $metrics = $payload['results'][0]['metrics'] ?? [];
        $visits = (int) ($metrics[1] ?? 0);
        $pageviews = (int) ($metrics[2] ?? 0);

        return [
            'visitors' => (int) ($metrics[0] ?? 0),
            'visits' => $visits,
            'pageviews' => $pageviews,
            'views_per_visit' => $visits > 0 ? $pageviews / $visits : 0.0,
            'bounce_rate' => (float) ($metrics[3] ?? 0),
            'visit_duration' => (int) ($metrics[4] ?? 0),
        ];
    }

    private function client(): PendingRequest
    {
        return Http::acceptJson()
            ->withToken((string) config('services.plausible.api_key'))
            ->timeout(10)
            ->throw()
            ->baseUrl((string) config('services.plausible.api_url'));
    }
}

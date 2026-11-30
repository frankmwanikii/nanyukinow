<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\PlausibleAnalytics;
use Illuminate\Http\Client\RequestException;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    public function __invoke(PlausibleAnalytics $analytics): Response
    {
        if (! $analytics->isConfigured()) {
            return Inertia::render('Admin/Analytics/Index', [
                'analytics' => [
                    'configured' => false,
                    'error' => null,
                ],
            ]);
        }

        try {
            $payload = $analytics->dashboard();
        } catch (RequestException $exception) {
            report($exception);

            $payload = [
                'configured' => true,
                'error' => 'Plausible could not be reached. Check the API key and try again.',
            ];
        }

        return Inertia::render('Admin/Analytics/Index', [
            'analytics' => $payload,
        ]);
    }
}

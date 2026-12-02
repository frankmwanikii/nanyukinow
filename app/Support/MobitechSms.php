<?php

namespace App\Support;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MobitechSms
{
    public function isConfigured(): bool
    {
        return filled(config('services.mobitech.api_key'))
            && filled(config('services.mobitech.sender_name'));
    }

    public static function normalizePhone(string $phone): ?string
    {
        $phone = preg_replace('/[\s().-]+/', '', trim($phone)) ?? '';

        if (preg_match('/^(?:\+254|254|0)?([17][0-9]{8})$/D', $phone, $matches)) {
            return '+254'.$matches[1];
        }

        return null;
    }

    public function send(string $phone, string $message): bool
    {
        try {
            $response = Http::baseUrl(config('services.mobitech.base_url'))
                ->acceptJson()
                ->withHeaders(['h_api_key' => config('services.mobitech.api_key')])
                ->withoutRedirecting()
                ->connectTimeout(3)
                ->timeout(8)
                ->post('/sms/sendsms', [
                    'mobile' => $phone,
                    'response_type' => 'json',
                    'sender_name' => config('services.mobitech.sender_name'),
                    'service_id' => config('services.mobitech.service_id'),
                    'message' => $message,
                ]);
        } catch (ConnectionException) {
            Log::warning('Could not confirm SMS submission to Mobitech.');

            return false;
        }

        $status = $response->json('0.status_code', $response->json('status_code'));

        if ($response->successful() && in_array($status, [1000, '1000'], true)) {
            return true;
        }

        Log::warning('Mobitech did not confirm SMS submission.', [
            'http_status' => $response->status(),
            'provider_status' => is_numeric($status) ? (int) $status : null,
        ]);

        return false;
    }
}

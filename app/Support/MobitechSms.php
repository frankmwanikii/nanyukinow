<?php

namespace App\Support;

use App\Models\SiteSetting;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MobitechSms
{
    public function isConfigured(): bool
    {
        return $this->apiKey() !== ''
            && $this->senderName() !== '';
    }

    public function apiKey(): string
    {
        $fromSettings = trim((string) SiteSetting::getValue('mobitech_api_key', ''));
        if ($fromSettings !== '') {
            return $fromSettings;
        }

        return trim((string) config('services.mobitech.api_key', ''));
    }

    public function senderName(): string
    {
        $fromSettings = trim((string) SiteSetting::getValue('mobitech_sender_name', ''));
        if ($fromSettings !== '') {
            return $fromSettings;
        }

        return trim((string) config('services.mobitech.sender_name', ''));
    }

    public function serviceId(): int
    {
        $fromSettings = trim((string) SiteSetting::getValue('mobitech_service_id', ''));
        if ($fromSettings !== '') {
            return (int) $fromSettings;
        }

        return (int) config('services.mobitech.service_id', 0);
    }

    public function baseUrl(): string
    {
        $fromSettings = rtrim(trim((string) SiteSetting::getValue('mobitech_base_url', '')), '/');
        if ($fromSettings !== '') {
            return $fromSettings;
        }

        return rtrim(trim((string) config('services.mobitech.base_url', 'https://textapi.mobitechtechnologies.com')), '/');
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
            $response = Http::baseUrl($this->baseUrl())
                ->acceptJson()
                ->withHeaders(['h_api_key' => $this->apiKey()])
                ->withoutRedirecting()
                ->connectTimeout(3)
                ->timeout(8)
                ->post('/sms/sendsms', [
                    'mobile' => $phone,
                    'response_type' => 'json',
                    'sender_name' => $this->senderName(),
                    'service_id' => $this->serviceId(),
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

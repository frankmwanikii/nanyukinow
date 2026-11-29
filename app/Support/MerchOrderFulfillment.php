<?php

namespace App\Support;

use App\Models\MerchOrder;
use Illuminate\Support\Facades\Log;

class MerchOrderFulfillment
{
    /**
     * Handle a Palpluss webhook event for a merch order.
     *
     * @param  array<string, mixed>  $transaction
     * @return 'handled'|'ignored'
     */
    public static function handleEvent(string $eventType, string $transactionId, array $transaction): string
    {
        $order = self::findOrder($transactionId);
        if ($order === null || $order->status === MerchOrder::STATUS_PAID) {
            return 'ignored';
        }

        if ($eventType !== 'transaction.success') {
            self::cancelIncomplete($order, $eventType);

            return 'handled';
        }

        $receipt = $transaction['mpesa_receipt'] ?? $transaction['mpesaReceipt'] ?? null;
        self::confirm($order, is_string($receipt) ? $receipt : null);

        return 'handled';
    }

    /**
     * @return 'paid'|'pending'|'cancelled'|'retry'|'ignored'|'skipped'
     */
    public static function confirm(MerchOrder $order, ?string $receipt = null): string
    {
        if ($order->status === MerchOrder::STATUS_PAID) {
            return 'paid';
        }

        if ($order->status !== MerchOrder::STATUS_PENDING) {
            return 'skipped';
        }

        $transactionId = (string) $order->payment_reference;
        if (! PalplussFulfillment::isPalplussReference($transactionId)) {
            return 'skipped';
        }

        $remote = PaymentGateway::fetchPalplussTransaction($transactionId);
        if ($remote['retry']) {
            return 'retry';
        }

        $confirmed = $remote['data'];
        if (! is_array($confirmed)) {
            return 'pending';
        }

        $status = strtoupper((string) ($confirmed['status'] ?? ''));
        if (in_array($status, ['', 'PENDING', 'PROCESSING'], true)) {
            return 'pending';
        }

        if ($status !== 'SUCCESS') {
            self::cancelIncomplete($order, 'transaction.'.strtolower($status));

            return $order->fresh()?->status === MerchOrder::STATUS_CANCELLED ? 'cancelled' : 'pending';
        }

        $amount = (int) round((float) ($confirmed['amount'] ?? 0));
        if ($amount !== (int) $order->subtotal) {
            Log::warning('Merch Palpluss payment amount mismatch', [
                'order_id' => $order->id,
                'transaction_id' => $transactionId,
                'amount' => $amount,
                'expected_amount' => (int) $order->subtotal,
            ]);

            return 'ignored';
        }

        $receipt ??= $confirmed['mpesa_receipt'] ?? $confirmed['mpesaReceipt'] ?? null;
        $notes = 'palpluss:'.$transactionId;
        if (is_string($receipt) && $receipt !== '') {
            $notes .= ' receipt '.$receipt;
        }

        $order->markPaid(is_string($receipt) ? $receipt : null, $notes);

        Log::info('Merch Palpluss payment confirmed', [
            'order_id' => $order->id,
            'reference' => $order->reference,
            'transaction_id' => $transactionId,
        ]);

        return 'paid';
    }

    public static function confirmOutstanding(): int
    {
        $confirmed = 0;

        MerchOrder::query()
            ->where('status', MerchOrder::STATUS_PENDING)
            ->where('payment_method', 'mpesa')
            ->where('created_at', '>=', now()->subDays(3))
            ->orderBy('id')
            ->each(function (MerchOrder $order) use (&$confirmed): void {
                if (self::confirm($order) === 'paid') {
                    $confirmed++;
                }
            });

        return $confirmed;
    }

    private static function findOrder(string $transactionId): ?MerchOrder
    {
        return MerchOrder::query()
            ->where('payment_reference', $transactionId)
            ->latest('id')
            ->first();
    }

    private static function cancelIncomplete(MerchOrder $order, string $eventType): void
    {
        if ($order->status !== MerchOrder::STATUS_PENDING) {
            return;
        }

        if (! in_array($eventType, ['transaction.failed', 'transaction.cancelled', 'transaction.expired', 'transaction.reversed'], true)) {
            return;
        }

        $order->markCancelled('Palpluss payment was not completed.');
    }
}

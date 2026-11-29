<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMerchCheckoutRequest;
use App\Models\MerchOrder;
use App\Models\MerchProduct;
use App\Support\MerchOrderFulfillment;
use App\Support\PaymentGateway;
use App\Support\PaymentMethods;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MerchCartController extends Controller
{
    public function checkout(StoreMerchCheckoutRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $productIds = collect($validated['items'])->pluck('product_id')->unique()->all();

        $products = MerchProduct::query()
            ->published()
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        if ($products->count() !== count($productIds)) {
            return response()->json([
                'ok' => false,
                'message' => 'One or more products are no longer available.',
            ], 422);
        }

        $lineItems = [];
        $subtotal = 0;

        foreach ($validated['items'] as $item) {
            /** @var MerchProduct $product */
            $product = $products->get((int) $item['product_id']);
            if (! $product || ! $product->isAvailable()) {
                return response()->json([
                    'ok' => false,
                    'message' => ($product?->name ?? 'A product').' is currently unavailable.',
                ], 422);
            }

            $qty = (int) $item['qty'];
            $lineTotal = $product->price * $qty;
            $subtotal += $lineTotal;

            $lineItems[] = [
                'product_id' => $product->id,
                'slug' => $product->slug,
                'name' => $product->name,
                'price' => $product->price,
                'qty' => $qty,
                'color' => isset($item['color']) ? trim((string) $item['color']) ?: null : null,
                'size' => isset($item['size']) ? trim((string) $item['size']) ?: null : null,
                'image' => $product->image_url,
                'line_total' => $lineTotal,
            ];
        }

        if ($subtotal < 1) {
            return response()->json([
                'ok' => false,
                'message' => 'Cart total must be greater than zero.',
            ], 422);
        }

        if (PaymentGateway::mobileMoneyProvider() !== PaymentGateway::PROVIDER_PALPLUSS) {
            return response()->json([
                'ok' => false,
                'message' => 'M-Pesa checkout is not available right now. Please try again later.',
            ], 422);
        }

        $order = MerchOrder::query()->create([
            'reference' => MerchOrder::generateReference(),
            'user_id' => $request->user()?->id,
            'customer_name' => isset($validated['customer_name'])
                ? (trim((string) $validated['customer_name']) ?: null)
                : null,
            'customer_phone' => $validated['customer_phone'],
            'customer_email' => $validated['customer_email'] ?? null,
            'items' => $lineItems,
            'subtotal' => $subtotal,
            'currency' => 'KES',
            'status' => MerchOrder::STATUS_PENDING,
            'payment_method' => PaymentMethods::MPESA,
        ]);

        $result = PaymentGateway::initiateMpesa([
            'amount' => $subtotal,
            'phone' => $validated['customer_phone'],
            'account_reference' => $order->reference,
            'transaction_desc' => 'Nanyuki Merch',
        ]);

        if (! ($result['ok'] ?? false)) {
            $order->update([
                'status' => MerchOrder::STATUS_FAILED,
                'notes' => $result['message'] ?? 'Payment initiation failed.',
            ]);

            return response()->json([
                'ok' => false,
                'message' => $result['message'] ?? PaymentGateway::FAILURE_MESSAGE,
            ], 422);
        }

        $order->update([
            'payment_reference' => $result['provider_ref'] ?? null,
        ]);

        return response()->json([
            'ok' => true,
            'order_reference' => $order->reference,
            'provider_ref' => $result['provider_ref'] ?? null,
            'message' => $result['message']
                ?? 'Check your phone and approve the M-Pesa prompt. Your order confirms when payment succeeds.',
        ]);
    }

    public function status(Request $request): JsonResponse
    {
        $reference = $request->string('reference')->toString();
        if ($reference === '') {
            return response()->json([
                'ok' => false,
                'message' => 'Missing order reference.',
            ], 422);
        }

        $order = MerchOrder::query()->where('reference', $reference)->first();
        if ($order === null) {
            return response()->json([
                'ok' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        if ($order->status === MerchOrder::STATUS_PENDING && $order->payment_reference) {
            MerchOrderFulfillment::confirm($order);
            $order->refresh();
        }

        return response()->json([
            'ok' => true,
            'status' => $order->status,
            'reference' => $order->reference,
            'subtotal' => $order->subtotal,
            'paid' => $order->status === MerchOrder::STATUS_PAID,
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\MerchCategory;
use App\Models\MerchOrder;
use App\Models\MerchProduct;
use App\Models\SiteSetting;
use App\Support\PaymentGateway;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MerchCartCheckoutTest extends TestCase
{
    use RefreshDatabase;

    private function seedPublishedProduct(): MerchProduct
    {
        $category = MerchCategory::query()->create([
            'name' => 'Apparel',
            'slug' => 'apparel',
            'sort_order' => 1,
        ]);

        return MerchProduct::factory()->published()->withCategory($category)->create([
            'name' => 'Soft Tee',
            'slug' => 'soft-tee',
            'price' => 2200,
            'stock_status' => MerchProduct::STOCK_IN_STOCK,
        ]);
    }

    private function enablePalpluss(): void
    {
        SiteSetting::query()->updateOrCreate(
            ['key' => 'mobile_money_provider'],
            ['value' => PaymentGateway::PROVIDER_PALPLUSS, 'group' => 'payments', 'type' => 'text', 'label' => 'Provider'],
        );
        SiteSetting::query()->updateOrCreate(
            ['key' => 'palpluss_mode'],
            ['value' => 'sandbox', 'group' => 'payments', 'type' => 'text', 'label' => 'Mode'],
        );
        SiteSetting::query()->updateOrCreate(
            ['key' => 'palpluss_sandbox_api_key'],
            ['value' => 'pp_test_key', 'group' => 'payments', 'type' => 'text', 'label' => 'Key'],
        );
        SiteSetting::forgetCache();
    }

    public function test_checkout_creates_pending_order_and_starts_stk(): void
    {
        $this->enablePalpluss();
        $product = $this->seedPublishedProduct();

        Http::fake([
            'api.palpluss.com/*' => Http::response([
                'success' => true,
                'data' => [
                    'transactionId' => '11111111-2222-3333-4444-555555555555',
                ],
            ], 200),
        ]);

        $this->postJson(route('merch.checkout'), [
            'customer_name' => 'Amina',
            'customer_phone' => '0712345678',
            'items' => [
                [
                    'product_id' => $product->id,
                    'qty' => 2,
                    'color' => 'Olive',
                    'size' => 'M',
                ],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('provider_ref', '11111111-2222-3333-4444-555555555555');

        $order = MerchOrder::query()->first();
        $this->assertNotNull($order);
        $this->assertSame(4400, $order->subtotal);
        $this->assertSame(MerchOrder::STATUS_PENDING, $order->status);
        $this->assertSame('11111111-2222-3333-4444-555555555555', $order->payment_reference);
        $this->assertCount(1, $order->items);
        $this->assertSame(2, $order->items[0]['qty']);
    }

    public function test_checkout_rejects_unavailable_product(): void
    {
        $this->enablePalpluss();
        $product = $this->seedPublishedProduct();
        $product->update(['stock_status' => MerchProduct::STOCK_OUT_OF_STOCK]);

        $this->postJson(route('merch.checkout'), [
            'customer_phone' => '0712345678',
            'items' => [
                ['product_id' => $product->id, 'qty' => 1],
            ],
        ])
            ->assertStatus(422)
            ->assertJsonPath('ok', false);
    }

    public function test_status_endpoint_reports_order(): void
    {
        $order = MerchOrder::factory()->create([
            'status' => MerchOrder::STATUS_PAID,
            'subtotal' => 600,
        ]);

        $this->getJson(route('merch.checkout.status', [
            'reference' => $order->reference,
        ]))
            ->assertOk()
            ->assertJsonPath('paid', true)
            ->assertJsonPath('status', 'paid');
    }
}

<?php

namespace Database\Factories;

use App\Models\MerchOrder;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MerchOrder>
 */
class MerchOrderFactory extends Factory
{
    protected $model = MerchOrder::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'reference' => MerchOrder::generateReference(),
            'user_id' => null,
            'customer_name' => fake()->name(),
            'customer_phone' => '2547'.fake()->numerify('########'),
            'customer_email' => fake()->safeEmail(),
            'items' => [
                [
                    'product_id' => 1,
                    'slug' => 'nanyuki-soft-tee',
                    'name' => 'Nanyuki Soft Tee',
                    'price' => 2200,
                    'qty' => 1,
                    'color' => 'Olive',
                    'size' => 'M',
                    'image' => null,
                ],
            ],
            'subtotal' => 2200,
            'currency' => 'KES',
            'status' => MerchOrder::STATUS_PENDING,
            'payment_method' => 'mpesa',
            'payment_reference' => null,
            'mpesa_receipt' => null,
            'notes' => null,
            'paid_at' => null,
        ];
    }

    public function paid(): static
    {
        return $this->state(fn () => [
            'status' => MerchOrder::STATUS_PAID,
            'paid_at' => now(),
        ]);
    }
}

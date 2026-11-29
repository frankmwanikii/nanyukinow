<?php

namespace App\Models;

use Database\Factories\MerchOrderFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class MerchOrder extends Model
{
    /** @use HasFactory<MerchOrderFactory> */
    use HasFactory;

    public const STATUS_PENDING = 'pending';

    public const STATUS_PAID = 'paid';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_FAILED = 'failed';

    protected $fillable = [
        'reference',
        'user_id',
        'customer_name',
        'customer_phone',
        'customer_email',
        'shipping_address',
        'items',
        'subtotal',
        'currency',
        'status',
        'payment_method',
        'payment_reference',
        'mpesa_receipt',
        'notes',
        'paid_at',
    ];

    protected function casts(): array
    {
        return [
            'items' => 'array',
            'shipping_address' => 'array',
            'subtotal' => 'integer',
            'paid_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function generateReference(): string
    {
        do {
            $reference = 'NNM'.strtoupper(Str::random(8));
        } while (static::query()->where('reference', $reference)->exists());

        return $reference;
    }

    public function markPaid(?string $receipt = null, ?string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_PAID,
            'paid_at' => now(),
            'mpesa_receipt' => $receipt ?: $this->mpesa_receipt,
            'notes' => $notes ?: $this->notes,
        ]);
    }

    public function markCancelled(?string $notes = null): void
    {
        if ($this->status !== self::STATUS_PENDING) {
            return;
        }

        $this->update([
            'status' => self::STATUS_CANCELLED,
            'notes' => $notes ?: $this->notes,
        ]);
    }
}

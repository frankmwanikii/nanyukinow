<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Cache;

class ListingVerification extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    public const PROOF_TYPES = [
        'business_permit' => 'Business permit / trade license',
        'ownership_or_lease' => 'Title deed, lease, or management letter',
        'utility_bill' => 'Utility bill matching the listing',
        'other' => 'Other supporting documents',
    ];

    protected $fillable = [
        'listing_id',
        'user_id',
        'proof_type',
        'notes',
        'documents',
        'status',
        'admin_notes',
        'reviewed_by',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'documents' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        $forget = fn () => Cache::forget('admin.badge.pending_verifications');

        static::saved($forget);
        static::deleted($forget);
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function proofTypeLabel(): string
    {
        return self::PROOF_TYPES[$this->proof_type] ?? $this->proof_type;
    }

    /**
     * @return array<string, mixed>
     */
    public function toAdminArray(): array
    {
        $documents = collect($this->documents ?? [])
            ->filter(fn ($doc) => is_array($doc) && ! empty($doc['url']))
            ->values()
            ->map(fn (array $doc, int $index) => [
                'index' => $index,
                'url' => $doc['url'],
                'download_url' => route('admin.verifications.documents.download', [
                    'verification' => $this,
                    'index' => $index,
                ]),
                'name' => $doc['name'] ?? basename((string) $doc['url']),
                'mime' => $doc['mime'] ?? null,
                'size' => $doc['size'] ?? null,
            ])
            ->all();

        return [
            'id' => $this->id,
            'listing_id' => $this->listing_id,
            'listing' => $this->listing ? [
                'id' => $this->listing->id,
                'title' => $this->listing->title,
                'slug' => $this->listing->slug,
                'image' => $this->listing->image_url,
                'location' => $this->listing->location,
                'is_verified' => (bool) $this->listing->is_verified,
                'claim_status' => $this->listing->claim_status,
                'user_id' => $this->listing->user_id,
            ] : null,
            'user_id' => $this->user_id,
            'user' => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
                'username' => $this->user->username,
            ] : null,
            'proof_type' => $this->proof_type,
            'proof_type_label' => $this->proofTypeLabel(),
            'notes' => $this->notes,
            'documents' => $documents,
            'status' => $this->status,
            'admin_notes' => $this->admin_notes,
            'reviewed_by' => $this->reviewed_by,
            'reviewer' => $this->reviewer ? [
                'id' => $this->reviewer->id,
                'name' => $this->reviewer->name,
            ] : null,
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

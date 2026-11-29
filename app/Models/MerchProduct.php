<?php

namespace App\Models;

use Database\Factories\MerchProductFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MerchProduct extends Model
{
    /** @use HasFactory<MerchProductFactory> */
    use HasFactory;

    public const STOCK_IN_STOCK = 'in_stock';

    public const STOCK_LOW_STOCK = 'low_stock';

    public const STOCK_OUT_OF_STOCK = 'out_of_stock';

    public const STOCK_MADE_TO_ORDER = 'made_to_order';

    /**
     * @var list<string>
     */
    public const STOCK_STATUSES = [
        self::STOCK_IN_STOCK,
        self::STOCK_LOW_STOCK,
        self::STOCK_OUT_OF_STOCK,
        self::STOCK_MADE_TO_ORDER,
    ];

    protected $fillable = [
        'merch_category_id',
        'name',
        'slug',
        'description',
        'price',
        'compare_at_price',
        'image_url',
        'gallery',
        'colors',
        'sizes',
        'stock_status',
        'is_published',
        'is_featured',
        'sort_order',
        'buy_url',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'gallery' => 'array',
            'colors' => 'array',
            'sizes' => 'array',
            'price' => 'integer',
            'compare_at_price' => 'integer',
            'is_published' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
            'published_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(MerchCategory::class, 'merch_category_id');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true)
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now());
    }

    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('is_featured', true);
    }

    public function isAvailable(): bool
    {
        return $this->stock_status !== self::STOCK_OUT_OF_STOCK;
    }

    /**
     * @return list<string>
     */
    public function galleryUrls(): array
    {
        $urls = is_array($this->gallery) ? $this->gallery : [];
        $normalized = array_values(array_filter(
            array_map(
                static fn ($url): string => trim((string) $url),
                $urls,
            ),
            static fn (string $url): bool => $url !== '',
        ));

        if ($this->image_url && ! in_array($this->image_url, $normalized, true)) {
            array_unshift($normalized, $this->image_url);
        }

        return $normalized;
    }

    /**
     * @return array{
     *     id: int,
     *     slug: string,
     *     name: string,
     *     description: string|null,
     *     price: int,
     *     compareAtPrice: int|null,
     *     image: string|null,
     *     gallery: list<string>,
     *     colors: list<string>,
     *     sizes: list<string>,
     *     stockStatus: string,
     *     available: bool,
     *     isFeatured: bool,
     *     category: string|null,
     *     categorySlug: string|null,
     *     buyUrl: string|null
     * }
     */
    public function toPublicArray(): array
    {
        $colors = is_array($this->colors) ? array_values(array_filter($this->colors)) : [];
        $sizes = is_array($this->sizes) ? array_values(array_filter($this->sizes)) : [];

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'price' => (int) $this->price,
            'compareAtPrice' => $this->compare_at_price !== null ? (int) $this->compare_at_price : null,
            'image' => $this->image_url,
            'gallery' => $this->galleryUrls(),
            'colors' => $colors,
            'sizes' => $sizes,
            'stockStatus' => $this->stock_status,
            'available' => $this->isAvailable(),
            'isFeatured' => (bool) $this->is_featured,
            'category' => $this->category?->name,
            'categorySlug' => $this->category?->slug,
            'buyUrl' => $this->buy_url,
        ];
    }
}

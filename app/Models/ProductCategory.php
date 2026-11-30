<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ProductCategory extends Model
{
    public const TYPE_SHOPPING = 'shopping';

    public const TYPE_SERVICES_PORTFOLIO = 'services_portfolio';

    protected $fillable = [
        'name',
        'slug',
        'category_type',
        'is_active',
        'usage_count',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'usage_count' => 'integer',
        ];
    }

    public static function makeSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'category';
        $slug = $base;
        $i = 1;

        while (static::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i;
            $i++;
        }

        return $slug;
    }

    public static function findOrCreateNamed(
        string $name,
        string $categoryType = self::TYPE_SHOPPING,
    ): self {
        $name = trim($name);
        $existing = static::query()
            ->where('category_type', $categoryType)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->first();

        if ($existing) {
            return $existing;
        }

        return static::query()->create([
            'name' => $name,
            'slug' => static::makeSlug($name),
            'category_type' => $categoryType,
            'is_active' => true,
            'usage_count' => 0,
        ]);
    }
}

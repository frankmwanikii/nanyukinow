<?php

namespace App\Http\Controllers;

use App\Models\MerchCategory;
use App\Models\MerchProduct;
use App\Models\SiteSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class MerchController extends Controller
{
    private const PER_PAGE = 12;

    public function index(Request $request): Response
    {
        $category = $request->string('category')->toString() ?: null;
        $q = $request->string('q')->toString() ?: null;
        $color = $request->string('color')->toString() ?: null;
        $size = $request->string('size')->toString() ?: null;
        $availability = $request->string('availability')->toString() ?: null;
        $sort = $request->string('sort')->toString() ?: 'featured';
        $minPrice = $request->filled('min_price') ? max(0, $request->integer('min_price')) : null;
        $maxPrice = $request->filled('max_price') ? max(0, $request->integer('max_price')) : null;
        $page = max(1, $request->integer('page') ?: 1);

        $baseQuery = MerchProduct::query()
            ->published()
            ->with('category');

        $facetSource = (clone $baseQuery)->get();

        $filtered = $this->applyFilters(
            (clone $baseQuery),
            $category,
            $q,
            $color,
            $size,
            $availability,
            $minPrice,
            $maxPrice,
        );

        $this->applySort($filtered, $sort);

        $paginator = $filtered
            ->paginate(self::PER_PAGE, ['*'], 'page', $page)
            ->withQueryString();

        $products = $paginator->getCollection()
            ->map(fn (MerchProduct $product) => $product->toPublicArray())
            ->values()
            ->all();

        $priceBounds = [
            'min' => (int) ($facetSource->min('price') ?? 0),
            'max' => (int) ($facetSource->max('price') ?? 0),
        ];

        return Inertia::render('Merch/Index', [
            'products' => [
                'data' => $products,
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'categories' => $this->publicCategories($facetSource),
            'facets' => $this->buildFacets($facetSource),
            'priceBounds' => $priceBounds,
            'filters' => [
                'category' => $category,
                'q' => $q,
                'color' => $color,
                'size' => $size,
                'availability' => $availability,
                'sort' => $sort,
                'min_price' => $minPrice,
                'max_price' => $maxPrice,
            ],
            'orderWhatsapp' => $this->orderWhatsapp(),
        ]);
    }

    public function show(string $slug): Response
    {
        $product = MerchProduct::query()
            ->published()
            ->with('category')
            ->where('slug', $slug)
            ->firstOrFail();

        $related = MerchProduct::query()
            ->published()
            ->with('category')
            ->whereKeyNot($product->id)
            ->when(
                $product->merch_category_id,
                fn ($q) => $q->where('merch_category_id', $product->merch_category_id),
            )
            ->orderByDesc('is_featured')
            ->orderBy('sort_order')
            ->limit(4)
            ->get()
            ->map(fn (MerchProduct $item) => $item->toPublicArray())
            ->values()
            ->all();

        return Inertia::render('Merch/Show', [
            'product' => $product->toPublicArray(),
            'related' => $related,
            'orderWhatsapp' => $this->orderWhatsapp(),
        ]);
    }

    /**
     * @param  Collection<int, MerchProduct>  $products
     * @return list<array{id: int, name: string, slug: string, count: int}>
     */
    private function publicCategories(Collection $products): array
    {
        $counts = $products
            ->filter(fn (MerchProduct $product) => $product->category !== null)
            ->groupBy(fn (MerchProduct $product) => $product->category->slug)
            ->map->count();

        return MerchCategory::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (MerchCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'count' => (int) ($counts[$category->slug] ?? 0),
            ])
            ->filter(fn (array $category) => $category['count'] > 0)
            ->values()
            ->all();
    }

    /**
     * @param  Collection<int, MerchProduct>  $products
     * @return array{
     *     colors: list<array{value: string, count: int}>,
     *     sizes: list<array{value: string, count: int}>,
     *     availability: list<array{value: string, label: string, count: int}>
     * }
     */
    private function buildFacets(Collection $products): array
    {
        $colorCounts = [];
        $sizeCounts = [];
        $availabilityCounts = [
            'in_stock' => 0,
            'out_of_stock' => 0,
        ];

        foreach ($products as $product) {
            foreach ((array) $product->colors as $color) {
                $color = trim((string) $color);
                if ($color === '') {
                    continue;
                }
                $colorCounts[$color] = ($colorCounts[$color] ?? 0) + 1;
            }

            foreach ((array) $product->sizes as $size) {
                $size = trim((string) $size);
                if ($size === '') {
                    continue;
                }
                $sizeCounts[$size] = ($sizeCounts[$size] ?? 0) + 1;
            }

            if ($product->isAvailable()) {
                $availabilityCounts['in_stock']++;
            } else {
                $availabilityCounts['out_of_stock']++;
            }
        }

        ksort($colorCounts);
        ksort($sizeCounts);

        return [
            'colors' => collect($colorCounts)
                ->map(fn (int $count, string $value) => ['value' => $value, 'count' => $count])
                ->values()
                ->all(),
            'sizes' => collect($sizeCounts)
                ->map(fn (int $count, string $value) => ['value' => $value, 'count' => $count])
                ->values()
                ->all(),
            'availability' => [
                [
                    'value' => 'in_stock',
                    'label' => 'In stock',
                    'count' => $availabilityCounts['in_stock'],
                ],
                [
                    'value' => 'out_of_stock',
                    'label' => 'Out of stock',
                    'count' => $availabilityCounts['out_of_stock'],
                ],
            ],
        ];
    }

    private function applyFilters(
        $query,
        ?string $category,
        ?string $q,
        ?string $color,
        ?string $size,
        ?string $availability,
        ?int $minPrice,
        ?int $maxPrice,
    ) {
        return $query
            ->when($category, function ($builder) use ($category) {
                $builder->whereHas('category', fn ($inner) => $inner->where('slug', $category));
            })
            ->when($q, function ($builder) use ($q) {
                $like = '%'.$q.'%';
                $builder->where(function ($inner) use ($like) {
                    $inner->where('name', 'like', $like)
                        ->orWhere('description', 'like', $like);
                });
            })
            ->when($color, function ($builder) use ($color) {
                $builder->whereJsonContains('colors', $color);
            })
            ->when($size, function ($builder) use ($size) {
                $builder->whereJsonContains('sizes', $size);
            })
            ->when($availability === 'in_stock', function ($builder) {
                $builder->where('stock_status', '!=', MerchProduct::STOCK_OUT_OF_STOCK);
            })
            ->when($availability === 'out_of_stock', function ($builder) {
                $builder->where('stock_status', MerchProduct::STOCK_OUT_OF_STOCK);
            })
            ->when($minPrice !== null, fn ($builder) => $builder->where('price', '>=', $minPrice))
            ->when($maxPrice !== null, fn ($builder) => $builder->where('price', '<=', $maxPrice));
    }

    private function applySort($query, string $sort): void
    {
        match ($sort) {
            'price_asc' => $query->orderBy('price')->orderBy('name'),
            'price_desc' => $query->orderByDesc('price')->orderBy('name'),
            'newest' => $query->orderByDesc('published_at')->orderBy('name'),
            'name' => $query->orderBy('name'),
            default => $query->orderByDesc('is_featured')
                ->orderBy('sort_order')
                ->orderBy('name'),
        };
    }

    private function orderWhatsapp(): ?string
    {
        $value = trim((string) SiteSetting::getValue('upgrade_whatsapp', ''));
        if ($value === '') {
            $value = trim((string) SiteSetting::getValue('contact_phone', ''));
        }

        $digits = preg_replace('/\D+/', '', $value) ?: '';

        return $digits !== '' ? $digits : null;
    }
}

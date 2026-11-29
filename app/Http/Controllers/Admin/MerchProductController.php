<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMerchProductRequest;
use App\Http\Requests\Admin\UpdateMerchProductRequest;
use App\Models\MerchCategory;
use App\Models\MerchProduct;
use App\Support\AdminPagination;
use App\Support\ListingMedia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class MerchProductController extends Controller
{
    public function index(Request $request): Response
    {
        $perPage = AdminPagination::perPage($request);
        $categoryId = $request->integer('category_id') ?: null;

        $products = MerchProduct::query()
            ->with('category')
            ->when($request->filled('q'), function ($query) use ($request) {
                $q = '%'.$request->string('q').'%';
                $query->where(function ($inner) use ($q) {
                    $inner->where('name', 'like', $q)
                        ->orWhere('slug', 'like', $q)
                        ->orWhere('description', 'like', $q);
                });
            })
            ->when($request->string('status')->toString() === 'published', fn ($q) => $q->where('is_published', true))
            ->when($request->string('status')->toString() === 'draft', fn ($q) => $q->where('is_published', false))
            ->when($categoryId, fn ($q) => $q->where('merch_category_id', $categoryId))
            ->orderBy('sort_order')
            ->orderByDesc('updated_at')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (MerchProduct $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'category' => $product->category?->name,
                'price' => $product->price,
                'image_url' => $product->image_url,
                'stock_status' => $product->stock_status,
                'is_published' => $product->is_published,
                'is_featured' => $product->is_featured,
                'updated_at' => $product->updated_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Merch/Index', [
            'products' => $products,
            'categories' => $this->categories(),
            'filters' => [
                'q' => $request->string('q')->toString(),
                'status' => $request->string('status')->toString(),
                'category_id' => $categoryId ? (string) $categoryId : '',
                'per_page' => $perPage,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Merch/Form', [
            'product' => null,
            'categories' => $this->categories(),
            'stockStatuses' => $this->stockStatuses(),
            'uploadUrl' => route('admin.merch.upload'),
        ]);
    }

    public function store(StoreMerchProductRequest $request): RedirectResponse
    {
        $product = MerchProduct::query()->create($this->payload($request->validated()));

        return redirect()
            ->route('admin.merch.edit', $product)
            ->with('success', 'Product created.');
    }

    public function edit(MerchProduct $merchProduct): Response
    {
        return Inertia::render('Admin/Merch/Form', [
            'product' => [
                'id' => $merchProduct->id,
                'name' => $merchProduct->name,
                'slug' => $merchProduct->slug,
                'merch_category_id' => $merchProduct->merch_category_id,
                'description' => $merchProduct->description,
                'price' => $merchProduct->price,
                'compare_at_price' => $merchProduct->compare_at_price,
                'image_url' => $merchProduct->image_url,
                'gallery' => is_array($merchProduct->gallery) ? $merchProduct->gallery : [],
                'colors' => is_array($merchProduct->colors) ? $merchProduct->colors : [],
                'sizes' => is_array($merchProduct->sizes) ? $merchProduct->sizes : [],
                'stock_status' => $merchProduct->stock_status,
                'is_published' => $merchProduct->is_published,
                'is_featured' => $merchProduct->is_featured,
                'sort_order' => $merchProduct->sort_order,
                'buy_url' => $merchProduct->buy_url,
                'published_at' => $merchProduct->published_at?->format('Y-m-d\TH:i'),
            ],
            'categories' => $this->categories(),
            'stockStatuses' => $this->stockStatuses(),
            'uploadUrl' => route('admin.merch.upload'),
        ]);
    }

    public function update(UpdateMerchProductRequest $request, MerchProduct $merchProduct): RedirectResponse
    {
        $merchProduct->update($this->payload($request->validated()));

        return redirect()
            ->route('admin.merch.edit', $merchProduct)
            ->with('success', 'Product updated.');
    }

    public function destroy(MerchProduct $merchProduct): RedirectResponse
    {
        $merchProduct->delete();

        return redirect()
            ->route('admin.merch.index')
            ->with('success', 'Product deleted.');
    }

    public function upload(Request $request): JsonResponse
    {
        $data = $request->validate([
            'image' => [
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp,gif',
                'max:10240',
            ],
        ], [
            'image.max' => 'Images must be 10MB or smaller.',
        ]);

        try {
            $url = ListingMedia::store($data['image'], 'merch');
        } catch (RuntimeException $e) {
            $message = str_contains($e->getMessage(), 'not writable')
                ? 'Could not save that image because storage is not writable. Please try again or contact support.'
                : 'Could not save that image. Try JPG, PNG, or WebP under 10MB.';

            return response()->json([
                'message' => $message,
                'errors' => ['image' => [$message]],
            ], 422);
        }

        return response()->json(['url' => $url], 201);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function payload(array $data): array
    {
        $gallery = collect($data['gallery'] ?? [])
            ->map(fn ($url) => ListingMedia::normalizePublicUrl(is_string($url) ? $url : null))
            ->filter()
            ->values()
            ->all();

        $imageUrl = ListingMedia::normalizePublicUrl($data['image_url'] ?? null)
            ?: ($gallery[0] ?? null);

        $colors = collect($data['colors'] ?? [])
            ->map(fn ($color) => trim((string) $color))
            ->filter()
            ->values()
            ->all();

        $sizes = collect($data['sizes'] ?? [])
            ->map(fn ($size) => trim((string) $size))
            ->filter()
            ->values()
            ->all();

        $payload = [
            'name' => $data['name'],
            'slug' => Str::slug(($data['slug'] ?? '') !== '' ? $data['slug'] : $data['name']),
            'merch_category_id' => $data['merch_category_id'] ?? null,
            'description' => isset($data['description']) ? (trim((string) $data['description']) ?: null) : null,
            'price' => (int) ($data['price'] ?? 0),
            'compare_at_price' => isset($data['compare_at_price']) && $data['compare_at_price'] !== ''
                ? (int) $data['compare_at_price']
                : null,
            'image_url' => $imageUrl,
            'gallery' => $gallery,
            'colors' => $colors,
            'sizes' => $sizes,
            'stock_status' => $data['stock_status'] ?? MerchProduct::STOCK_IN_STOCK,
            'is_published' => (bool) ($data['is_published'] ?? false),
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'buy_url' => isset($data['buy_url']) ? (trim((string) $data['buy_url']) ?: null) : null,
            'published_at' => $data['published_at'] ?? null,
        ];

        if ($payload['is_published'] && empty($payload['published_at'])) {
            $payload['published_at'] = now();
        }

        return $payload;
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    private function categories(): array
    {
        return MerchCategory::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (MerchCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
            ])
            ->all();
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function stockStatuses(): array
    {
        return [
            ['value' => MerchProduct::STOCK_IN_STOCK, 'label' => 'In stock'],
            ['value' => MerchProduct::STOCK_LOW_STOCK, 'label' => 'Low stock'],
            ['value' => MerchProduct::STOCK_OUT_OF_STOCK, 'label' => 'Out of stock'],
            ['value' => MerchProduct::STOCK_MADE_TO_ORDER, 'label' => 'Made to order'],
        ];
    }
}

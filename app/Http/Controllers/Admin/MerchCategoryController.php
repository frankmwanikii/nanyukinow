<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MerchCategory;
use App\Support\AdminPagination;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class MerchCategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $perPage = AdminPagination::perPage($request);

        $categories = MerchCategory::query()
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (MerchCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'sort_order' => $category->sort_order,
                'products_count' => $category->products_count,
                'updated_at' => $category->updated_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/MerchCategories/Index', [
            'categories' => $categories,
            'filters' => [
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $slug = Str::slug($data['name']);
        if ($slug === '') {
            return back()->withErrors(['name' => 'Enter a valid category name.'])->withInput();
        }

        if (MerchCategory::query()->where('slug', $slug)->exists()) {
            return back()->withErrors(['name' => 'That category already exists.'])->withInput();
        }

        MerchCategory::query()->create([
            'name' => $data['name'],
            'slug' => $slug,
            'sort_order' => $data['sort_order'] ?? ((int) MerchCategory::query()->max('sort_order') + 1),
        ]);

        return back()->with('success', 'Merch category created.');
    }

    public function update(Request $request, MerchCategory $merchCategory): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $slug = Str::slug($data['name']);
        if ($slug === '') {
            return back()->withErrors(['name' => 'Enter a valid category name.'])->withInput();
        }

        if (MerchCategory::query()->where('slug', $slug)->whereKeyNot($merchCategory->id)->exists()) {
            return back()->withErrors(['name' => 'That category already exists.'])->withInput();
        }

        $merchCategory->update([
            'name' => $data['name'],
            'slug' => $slug,
            'sort_order' => $data['sort_order'] ?? $merchCategory->sort_order,
        ]);

        return back()->with('success', 'Merch category updated.');
    }

    public function destroy(MerchCategory $merchCategory): RedirectResponse
    {
        if ($merchCategory->products()->exists()) {
            return back()->withErrors([
                'category' => 'Move or delete products in this category first.',
            ]);
        }

        $merchCategory->delete();

        return back()->with('success', 'Merch category deleted.');
    }
}

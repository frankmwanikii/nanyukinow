<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\ProductCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductCategoryController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'category_type' => [
                'sometimes',
                'string',
                'in:shopping,services_portfolio',
            ],
        ]);

        $category = ProductCategory::findOrCreateNamed(
            $data['name'],
            $data['category_type'] ?? ProductCategory::TYPE_SHOPPING,
        );

        return response()->json([
            'category' => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
            ],
        ], 201);
    }
}

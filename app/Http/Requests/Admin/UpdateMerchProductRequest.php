<?php

namespace App\Http\Requests\Admin;

use App\Models\MerchProduct;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMerchProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->is_admin;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $productId = $this->route('merchProduct')?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('merch_products', 'slug')->ignore($productId),
            ],
            'merch_category_id' => [
                Rule::requiredIf(fn () => $this->boolean('is_published')),
                'nullable',
                'integer',
                'exists:merch_categories,id',
            ],
            'description' => ['nullable', 'string', 'max:5000'],
            'price' => ['required', 'integer', 'min:0', 'max:10000000'],
            'compare_at_price' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'image_url' => ['nullable', 'string', 'max:2048'],
            'gallery' => ['nullable', 'array', 'max:12'],
            'gallery.*' => ['nullable', 'string', 'max:2048'],
            'colors' => ['nullable', 'array', 'max:20'],
            'colors.*' => ['nullable', 'string', 'max:60'],
            'sizes' => ['nullable', 'array', 'max:20'],
            'sizes.*' => ['nullable', 'string', 'max:40'],
            'stock_status' => ['required', Rule::in(MerchProduct::STOCK_STATUSES)],
            'is_published' => ['boolean'],
            'is_featured' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'buy_url' => ['nullable', 'string', 'max:2048', 'url'],
            'published_at' => ['nullable', 'date'],
        ];
    }
}

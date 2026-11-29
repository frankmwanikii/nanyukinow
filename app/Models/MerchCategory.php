<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MerchCategory extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'sort_order',
    ];

    /**
     * @return HasMany<MerchProduct, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(MerchProduct::class);
    }
}

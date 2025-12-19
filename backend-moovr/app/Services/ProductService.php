<?php

namespace App\Services;

use App\Jobs\SendWebhook;
use App\Models\Audit;
use App\Models\Product;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ProductService
{
    public function create(array $data, $actor = null): Product
    {
        $product = Product::create($data);

        Audit::create([
            'action' => 'create',
            'product_id' => $product->id,
            'before_data' => null,
            'after_data' => $product->toArray(),
        ]);

        dispatch(new SendWebhook('product.created', $product));

        return $product;
    }

    public function update(int $id, array $data, $actor = null): Product
    {
        $product = Product::findOrFail($id);
        $before = $product->toArray();
        $product->update($data);

        Audit::create([
            'action' => 'update',
            'product_id' => $product->id,
            'before_data' => $before,
            'after_data' => $product->toArray(),
        ]);

        dispatch(new SendWebhook('product.updated', $product));

        return $product->fresh();
    }

    public function delete(int $id, $actor = null): void
    {
        $product = Product::findOrFail($id);
        $before = $product->toArray();
        $product->delete();

        Audit::create([
            'action' => 'delete',
            'product_id' => $id,
            'before_data' => $before,
            'after_data' => null,
        ]);
    }

    public function duplicate(int $id, $actor = null): Product
    {
        $product = Product::findOrFail($id);
        $copy = $product->replicate(['created_at', 'updated_at']);
        $copy->sku = Str::random(8);
        $copy->push();

        Audit::create([
            'action' => 'duplicate',
            'product_id' => $copy->id,
            'before_data' => $product->toArray(),
            'after_data' => $copy->toArray(),
        ]);

        dispatch(new SendWebhook('product.created', $copy));

        return $copy;
    }
}

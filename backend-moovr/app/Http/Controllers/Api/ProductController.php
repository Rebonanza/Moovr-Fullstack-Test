<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\ProductService;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\ProductStoreRequest;
use App\Http\Requests\ProductUpdateRequest;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    protected ProductService $service;

    public function __construct(ProductService $service)
    {
        $this->service = $service;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Product::query();

        if ($q = $request->query('q')) {
            $query->where('name', 'like', "%{$q}%")->orWhere('sku', 'like', "%{$q}%");
        }

        // Sorting
        $sortField = $request->query('sort', 'created_at');
        $sortOrder = $request->query('order', 'desc');
        
        // Validate sort field to prevent SQL injection
        $allowedSortFields = ['name', 'sku', 'status', 'created_at', 'updated_at'];
        if (in_array($sortField, $allowedSortFields)) {
            $query->orderBy($sortField, $sortOrder === 'asc' ? 'asc' : 'desc');
        }

        $perPage = (int) $request->query('per_page', 15);

        return response()->json($query->paginate($perPage));
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json($product);
    }

    public function store(ProductStoreRequest $request): JsonResponse
    {
        $data = $request->only(['name', 'sku', 'description', 'status', 'custom_attributes']);
        $product = $this->service->create($data, $request->user());
        return response()->json($product, 201);
    }

    public function update(ProductUpdateRequest $request, Product $product): JsonResponse
    {
        $data = $request->only(['name', 'sku', 'description', 'status', 'custom_attributes']);
        $updated = $this->service->update($product->id, $data, $request->user());
        return response()->json($updated);
    }

    public function destroy(Product $product): JsonResponse
    {
        $this->service->delete($product->id, auth()->user());
        return response()->json([], 204);
    }

    public function duplicate(Product $product): JsonResponse
    {
        $duplicated = $this->service->duplicate($product->id, auth()->user());
        return response()->json($duplicated, 201);
    }
}

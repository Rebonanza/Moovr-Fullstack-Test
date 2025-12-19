<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProductController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::middleware('auth:sanctum')->prefix('v1')->group(function () {
    Route::get('products', [ProductController::class, 'index']);
    Route::post('products', [ProductController::class, 'store']);
    Route::get('products/{product}', [ProductController::class, 'show']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);
    Route::post('products/{product}/duplicate', [ProductController::class, 'duplicate']);
    Route::get('me', function (\Illuminate\Http\Request $request) {
        return $request->user();
    });
    Route::get('products/{product}/audits', function (\App\Models\Product $product) {
        return App\Models\Audit::where('product_uuid', $product->uuid)->orderBy('created_at', 'desc')->get();
    });

    // Import / Export endpoints
    Route::post('products/import', [\App\Http\Controllers\Api\ImportController::class, 'import']);
    Route::get('products/export', [\App\Http\Controllers\Api\ImportController::class, 'export']);
});

// Public auth routes
Route::prefix('v1')->group(function () {
    Route::post('auth/register', [\App\Http\Controllers\Api\AuthController::class, 'register']);
    Route::post('auth/login', [\App\Http\Controllers\Api\AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('auth/refresh', [\App\Http\Controllers\Api\AuthController::class, 'refresh']);
    Route::post('auth/logout', [\App\Http\Controllers\Api\AuthController::class, 'logout'])->middleware('auth:sanctum');
});

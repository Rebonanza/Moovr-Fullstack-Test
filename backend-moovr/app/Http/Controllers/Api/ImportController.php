<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessImport;
use App\Jobs\ProcessExport;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ImportController extends Controller
{
    public function import(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:csv',
        ]);

        $path = $request->file('file')->store('imports');

        ProcessImport::dispatch($path);

        return response()->json(['message' => 'Import queued'], 202);
    }

    public function export(Request $request): JsonResponse
    {
        $options = $request->only(['q', 'filters']);
        ProcessExport::dispatch($options);
        return response()->json(['message' => 'Export queued'], 202);
    }
}

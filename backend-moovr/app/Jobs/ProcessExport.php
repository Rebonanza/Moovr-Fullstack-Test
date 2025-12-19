<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use App\Models\Product;
use Carbon\Carbon;

class ProcessExport implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected array $options;

    public function __construct(array $options = [])
    {
        $this->options = $options;
    }

    public function handle(): void
    {
        Storage::makeDirectory('exports');

        $filename = 'exports/products_'.Carbon::now()->format('Ymd_His').'.csv';
        $fullPath = Storage::path($filename);
        $handle = fopen($fullPath, 'w');

        if ($handle === false) {
            Log::error('Could not open export file for writing', ['path' => $fullPath]);
            return;
        }

        // header
        fputcsv($handle, ['id', 'name', 'sku', 'description', 'status', 'custom_attributes', 'created_at', 'updated_at']);

        Product::chunk(200, function ($products) use ($handle) {
            foreach ($products as $p) {
                fputcsv($handle, [
                    $p->id,
                    $p->name,
                    $p->sku,
                    $p->description,
                    $p->status,
                    is_array($p->custom_attributes) ? json_encode($p->custom_attributes) : $p->custom_attributes,
                    $p->created_at?->toDateTimeString(),
                    $p->updated_at?->toDateTimeString(),
                ]);
            }
        });

        fclose($handle);

        Log::info('Export completed', ['file' => $fullPath]);
    }
}

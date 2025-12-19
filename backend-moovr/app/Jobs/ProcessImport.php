<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use App\Models\Product;
use App\Models\Audit;
use Carbon\Carbon;

class ProcessImport implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected string $path;
    protected int $batchSize = 100;

    public function __construct(string $path)
    {
        $this->path = $path;
    }

    public function handle(): void
    {
        $fullPath = Storage::path($this->path);

        if (!file_exists($fullPath)) {
            Log::error('Import file not found', ['path' => $fullPath]);
            return;
        }

        $handle = fopen($fullPath, 'r');
        if ($handle === false) {
            Log::error('Unable to open import file', ['path' => $fullPath]);
            return;
        }

        $header = fgetcsv($handle);
        if (empty($header) || !is_array($header)) {
            Log::error('Invalid CSV header', ['path' => $fullPath]);
            fclose($handle);
            return;
        }

        $batch = [];
        $skus = [];
        $now = Carbon::now()->toDateTimeString();

        while (($row = fgetcsv($handle)) !== false) {
            if (count($row) !== count($header)) {
                // skip invalid row length
                continue;
            }

            $data = array_combine($header, $row);

            $custom = [];
            $productRow = [
                'name' => $data['name'] ?? null,
                'sku' => $data['sku'] ?? null,
                'description' => $data['description'] ?? null,
                'status' => $data['status'] ?? 'draft',
            ];

            foreach ($data as $col => $val) {
                if (str_starts_with($col, 'custom_')) {
                    $key = substr($col, 7);
                    $custom[$key] = $val;
                }
            }

            $productRow['custom_attributes'] = json_encode($custom ?: null);
            $productRow['created_at'] = $now;
            $productRow['updated_at'] = $now;

            // basic validation: require name and sku
            if (empty($productRow['name']) || empty($productRow['sku'])) {
                continue;
            }

            $batch[] = $productRow;
            $skus[] = $productRow['sku'];

            if (count($batch) >= $this->batchSize) {
                $this->insertBatch($batch, $skus);
                $batch = [];
                $skus = [];
            }
        }

        if (!empty($batch)) {
            $this->insertBatch($batch, $skus);
        }

        fclose($handle);

        Log::info('Import processed', ['file' => $fullPath]);
    }

    protected function insertBatch(array $batch, array $skus): void
    {
        // Remove rows whose SKUs already exist
        $existing = Product::whereIn('sku', $skus)->pluck('sku')->all();
        $filtered = array_filter($batch, function ($r) use ($existing) {
            return !in_array($r['sku'], $existing, true);
        });

        if (empty($filtered)) {
            return;
        }

        DB::beginTransaction();
        try {
            DB::table('products')->insert(array_values($filtered));

            // fetch inserted products by sku
            $inserted = Product::whereIn('sku', array_column($filtered, 'sku'))->get();

            $auditRows = [];
            foreach ($inserted as $p) {
                $auditRows[] = [
                    'action' => 'import',
                    'product_id' => $p->id,
                    'before_data' => null,
                    'after_data' => json_encode($p->toArray()),
                    'created_at' => Carbon::now()->toDateTimeString(),
                ];
            }

            if (!empty($auditRows)) {
                DB::table('audits')->insert($auditRows);
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('Import batch insert failed: '.$e->getMessage());
        }
    }
}

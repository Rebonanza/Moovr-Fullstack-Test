<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SendWebhook implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected string $event;
    protected $product;

    public function __construct(string $event, $product)
    {
        $this->event = $event;
        $this->product = $product;
    }

    public function handle(): void
    {
        // For now: no persistence of webhook urls in DB. This is a placeholder
        // to send the payload to a configured external URL if present.
        $url = config('services.webhook.endpoint');
        $payload = [
            'event' => $this->event,
            'product_id' => $this->product->id ?? null,
            'timestamp' => now()->toISOString(),
            'data' => $this->product->toArray(),
        ];

        if (empty($url)) {
            Log::info('Webhook skipped, no endpoint configured', $payload);
            return;
        }

        try {
            Http::timeout(5)->post($url, $payload);
        } catch (\Throwable $e) {
            Log::error('Webhook send failed: '.$e->getMessage(), ['url' => $url]);
        }
    }
}

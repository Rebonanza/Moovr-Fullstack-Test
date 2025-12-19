<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Product;
use App\Models\Audit;
use App\Models\RefreshToken;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Create an admin user with known credentials
        $admin = User::factory()->create([
            'name' => 'Administrator',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
        ]);

        // Sample products
        $products = collect([
            ['name' => 'Acoustic Shoes', 'sku' => 'AC-001', 'description' => 'Comfortable everyday shoes', 'status' => 'published', 'custom_attributes' => ['color' => 'black', 'size' => 42]],
            ['name' => 'Travel Backpack', 'sku' => 'TB-100', 'description' => 'Lightweight travel backpack', 'status' => 'published', 'custom_attributes' => ['volume' => '30L']],
            ['name' => 'Office Lamp', 'sku' => 'OL-550', 'description' => 'LED desk lamp', 'status' => 'draft', 'custom_attributes' => ['watt' => 12]],
        ])->map(fn($p) => Product::create($p));

        // Audits for products
        foreach ($products as $product) {
            Audit::create([
                'action' => 'created',
                'product_id' => $product->id,
                'before_data' => null,
                'after_data' => $product->toArray(),
            ]);
        }

        $this->command->info('Database seeded: admin@admin.example (password: password)');
    }
}

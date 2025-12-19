<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add product_uuid column to audits table
        Schema::table('audits', function (Blueprint $table) {
            $table->uuid('product_uuid')->nullable()->after('product_id');
        });

        // Copy UUIDs from products to audits
        DB::statement('
            UPDATE audits a
            INNER JOIN products p ON a.product_id = p.id
            SET a.product_uuid = p.uuid
        ');

        // Make product_uuid non-nullable and indexed
        Schema::table('audits', function (Blueprint $table) {
            $table->uuid('product_uuid')->nullable(false)->change();
            $table->index('product_uuid');
        });
    }

    public function down(): void
    {
        Schema::table('audits', function (Blueprint $table) {
            $table->dropIndex(['product_uuid']);
            $table->dropColumn('product_uuid');
        });
    }
};

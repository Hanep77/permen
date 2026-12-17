<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('schedules', function (Blueprint $table) {
            $table->unsignedSmallInteger('recurrence_interval')->default(1);
            $table->json('recurrence_days')->nullable();
            $table->tinyInteger('recurrence_month_day')->nullable();
            $table->date('recurrence_ends_at')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('schedules', function (Blueprint $table) {
            $table->dropColumn([
                'recurrence_interval',
                'recurrence_days',
                'recurrence_month_day',
                'recurrence_ends_at',
            ]);
        });
    }
};

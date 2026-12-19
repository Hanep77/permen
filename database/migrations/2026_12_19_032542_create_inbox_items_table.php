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
        Schema::create('inbox_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained();
            $table->string('title', 100);
            $table->text('content')->nullable();
            $table->enum('status', ['unread', 'processed'])->default('unread');
            $table->dateTime('processed_at')->nullable();
            $table->enum('converted_to', ['todo', 'note'])->nullable();
            $table->unsignedBigInteger('converted_id')->nullable();
            $table->softDeletes();
            $table->uuid('deleted_batch')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('inbox_items');
    }
};

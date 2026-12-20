<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('server_auto_actions')) {
            return;
        }

        Schema::create('server_auto_actions', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedInteger('server_id')->unique();
            $table->string('action', 20)->default('suspend');
            $table->timestamp('due_at');
            $table->timestamp('executed_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();

            $table->index(['executed_at', 'due_at']);
            $table->foreign('server_id')->references('id')->on('servers')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('server_auto_actions');
    }
};

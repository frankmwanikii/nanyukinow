<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->text('review_notes')->nullable()->after('status');
            $table->timestamp('review_notes_at')->nullable()->after('review_notes');
            $table->foreignId('review_notes_by')
                ->nullable()
                ->after('review_notes_at')
                ->constrained('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropConstrainedForeignId('review_notes_by');
            $table->dropColumn(['review_notes', 'review_notes_at']);
        });
    }
};

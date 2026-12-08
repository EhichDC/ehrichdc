<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Die Übersicht fragt je Kontakt die letzte Aktivität und den letzten Phasenwechsel ab
 * (OverviewController, Filter „Ohne nächsten Schritt“). Ohne Index wäre das je Kontakt ein Scan des Protokolls.
 */
class AddSubjectIndexToActivityLogTable extends Migration
{
    public function up()
    {
        Schema::table('activity_log', function (Blueprint $table) {
            // Nur subject_id: die Tabelle ist MyISAM (Schlüssel max. 1000 Byte), und die ID ist ohnehin sehr selektiv.
            $table->index('subject_id', 'activity_log_subject_id_index');
        });
    }

    public function down()
    {
        Schema::table('activity_log', function (Blueprint $table) {
            $table->dropIndex('activity_log_subject_id_index');
        });
    }
}

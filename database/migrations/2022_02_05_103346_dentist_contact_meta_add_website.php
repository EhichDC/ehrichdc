<?php

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

class DentistContactMetaAddWebsite extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // Column already exists on the live schema, but the migration was never recorded
        if (Schema::hasColumn('dentist_contact_metas', 'website')) {
            return;
        }

        Schema::table('dentist_contact_metas', function (Blueprint $table) {
            $table->string('website', 64)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('dentist_contact_metas', function (Blueprint $table) {
            $table->dropColumn('website');
        });
    }
}

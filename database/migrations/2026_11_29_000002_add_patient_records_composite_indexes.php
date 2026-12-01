<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('medical_records', function (Blueprint $table) {
            $table->index(['patient_id', 'record_date'], 'idx_med_records_patient_date');
            $table->index(['patient_id', 'record_type', 'record_date'], 'idx_med_records_patient_type_date');
        });

        Schema::table('prescriptions', function (Blueprint $table) {
            $table->index(['patient_id', 'created_at'], 'idx_prescriptions_patient_created');
            $table->index(['doctor_id', 'created_at'], 'idx_prescriptions_doctor_created');
        });

        Schema::table('appointments', function (Blueprint $table) {
            $table->index(['patient_id', 'status', 'appointment_date'], 'idx_appts_patient_status_date');
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropIndex('idx_appts_patient_status_date');
        });

        Schema::table('prescriptions', function (Blueprint $table) {
            $table->dropIndex('idx_prescriptions_patient_created');
            $table->dropIndex('idx_prescriptions_doctor_created');
        });

        Schema::table('medical_records', function (Blueprint $table) {
            $table->dropIndex('idx_med_records_patient_date');
            $table->dropIndex('idx_med_records_patient_type_date');
        });
    }
};

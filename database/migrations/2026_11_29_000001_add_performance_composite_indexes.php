<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->index(['facility_id', 'appointment_date', 'status'], 'idx_appts_facility_date_status');
            $table->index(['doctor_id', 'appointment_date', 'status'], 'idx_appts_doctor_date_status');
            $table->index(['doctor_facility_id', 'appointment_date', 'status'], 'idx_appts_doc_facility_date_status');
            $table->index(['patient_id', 'appointment_date'], 'idx_appts_patient_date');
            $table->index(['appointment_date', 'status'], 'idx_appts_date_status');
        });

        Schema::table('doctor_schedules', function (Blueprint $table) {
            $table->index(['doctor_profile_id', 'day_of_week', 'is_active'], 'idx_sched_profile_day_active');
            $table->index(['doctor_facility_id', 'day_of_week', 'is_active'], 'idx_sched_facility_day_active');
        });

        Schema::table('queue_tickets', function (Blueprint $table) {
            $table->index(['queue_date', 'status', 'ticket_number'], 'idx_tickets_date_status_number');
            $table->index(['appointment_id', 'status'], 'idx_tickets_appt_status');
        });
    }

    public function down(): void
    {
        Schema::table('queue_tickets', function (Blueprint $table) {
            $table->dropIndex('idx_tickets_date_status_number');
            $table->dropIndex('idx_tickets_appt_status');
        });

        Schema::table('doctor_schedules', function (Blueprint $table) {
            $table->dropIndex('idx_sched_profile_day_active');
            $table->dropIndex('idx_sched_facility_day_active');
        });

        Schema::table('appointments', function (Blueprint $table) {
            $table->dropIndex('idx_appts_facility_date_status');
            $table->dropIndex('idx_appts_doctor_date_status');
            $table->dropIndex('idx_appts_doc_facility_date_status');
            $table->dropIndex('idx_appts_patient_date');
            $table->dropIndex('idx_appts_date_status');
        });
    }
};

<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\ConnectApiLog;
use App\Models\ConnectAppointmentLink;
use App\Models\ConnectCredential;
use App\Models\ConnectUsageDaily;
use App\Models\DoctorFacility;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Group;
use App\Models\Specialty;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Tests\TestCase;

class AdminPlatformAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_super_admin_analytics_endpoint_returns_real_platform_and_api_data(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $patient = User::factory()->create(['role' => 'patient']);
        $doctorUser = User::factory()->create(['role' => 'doctor']);

        $group = Group::create([
            'name_ar' => 'مجموعة الرعاية الشاملة',
            'slug' => 'care-group',
            'status' => 'active',
        ]);

        $hospitalA = Facility::create([
            'group_id' => $group->id,
            'name' => 'مستشفى الرياض التخصصي',
            'type' => 'hospital',
            'city' => 'الرياض',
            'is_active' => true,
            'is_verified' => true,
        ]);

        $clinicB = Facility::create([
            'group_id' => $group->id,
            'name' => 'عيادات جدة الحديثة',
            'type' => 'clinic',
            'city' => 'جدة',
            'is_active' => true,
            'is_verified' => false,
        ]);

        $specialty = Specialty::create([
            'name_ar' => 'الباطنة',
            'name_en' => 'Internal Medicine',
            'slug' => 'internal-medicine',
            'icon_slug' => 'stethoscope',
        ]);

        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'specialty_id' => $specialty->id,
            'clinic_id' => $hospitalA->id,
            'title_ar' => 'استشاري',
            'consultation_fee' => 250,
            'waiting_time_minutes' => 15,
            'is_available_today' => true,
            'approval_status' => 'approved',
        ]);

        DoctorFacility::firstOrCreate([
            'doctor_profile_id' => $doctor->id,
            'facility_id' => $hospitalA->id,
        ]);

        $today = Carbon::today()->toDateString();

        $completedAppt = Appointment::create([
            'booking_reference' => 'TB-ADM001',
            'patient_id' => $patient->id,
            'doctor_id' => $doctor->id,
            'facility_id' => $hospitalA->id,
            'appointment_date' => $today,
            'appointment_time' => '16:00:00',
            'status' => 'completed',
            'payment_status' => 'paid',
            'consultation_fee' => 250,
            'total_amount' => 250,
        ]);

        Appointment::create([
            'booking_reference' => 'TB-ADM002',
            'patient_id' => $patient->id,
            'doctor_id' => $doctor->id,
            'facility_id' => $clinicB->id,
            'appointment_date' => $today,
            'appointment_time' => '17:00:00',
            'status' => 'no_show',
            'consultation_fee' => 150,
            'total_amount' => 150,
        ]);

        // Create an active Live API credential scoped strictly to hospitalA
        $keys = ConnectCredential::generateKeyPair('live');
        $cred = ConnectCredential::create([
            'owner_type' => Facility::class,
            'owner_id' => $hospitalA->id,
            'integration_name' => 'مستشفى الرياض HIS Bridge',
            'environment' => 'live',
            'pk_prefix' => $keys['pk_prefix'],
            'pk_display' => $keys['pk'],
            'pk_hash' => $keys['pk_hash'],
            'sk_prefix' => $keys['sk_prefix'],
            'sk_encrypted' => Crypt::encryptString($keys['sk']),
            'sk_hash' => $keys['sk_hash'],
            'scopes' => [(string) $hospitalA->id => ['read', 'book']],
            'status' => 'active',
            'last_used_at' => now(),
        ]);

        ConnectUsageDaily::create([
            'credential_id' => $cred->id,
            'usage_date' => $today,
            'request_count' => 42,
        ]);

        ConnectApiLog::create([
            'credential_id' => $cred->id,
            'request_id' => 'req-test-1',
            'method' => 'POST',
            'path' => '/api/v1/connect/bookings',
            'status_code' => 201,
            'duration_ms' => 120,
            'created_at' => now(),
        ]);

        ConnectAppointmentLink::create([
            'appointment_id' => $completedAppt->id,
            'credential_id' => $cred->id,
            'external_appointment_id' => 'EXT-100',
            'patient_name_snapshot' => $patient->name,
            'patient_phone_snapshot' => '+966500000001',
            'public_token_hash' => hash('sha256', 'tok-1'),
            'public_token_expires_at' => now()->addDays(7),
        ]);

        // Also create an unrelated Group wildcard sandbox credential with 0 facilities;
        // it must NOT falsely mark clinicB as having an API!
        $emptyGroup = Group::create([
            'name_ar' => 'مجموعة اختبار فارغة',
            'slug' => 'empty-test-group',
            'status' => 'active',
        ]);
        $sandboxKeys = ConnectCredential::generateKeyPair('sandbox');
        ConnectCredential::create([
            'owner_type' => Group::class,
            'owner_id' => $emptyGroup->id,
            'integration_name' => 'Sandbox Wildcard Test',
            'environment' => 'sandbox',
            'pk_prefix' => $sandboxKeys['pk_prefix'],
            'pk_display' => $sandboxKeys['pk'],
            'pk_hash' => $sandboxKeys['pk_hash'],
            'sk_prefix' => $sandboxKeys['sk_prefix'],
            'sk_encrypted' => Crypt::encryptString($sandboxKeys['sk']),
            'sk_hash' => $sandboxKeys['sk_hash'],
            'scopes' => ['*' => ['*']],
            'status' => 'active',
        ]);

        // 1. Page route renders cleanly
        $this->actingAs($admin)
            ->get('/admin/analytics')
            ->assertOk();

        // 2. Dedicated JSON endpoint returns exact aggregated real metrics
        $res = $this->actingAs($admin)
            ->getJson('/api/admin/analytics?range=all');

        $res->assertOk()
            ->assertJsonPath('role_view', 'super_admin')
            ->assertJsonPath('summary.total_appointments', 2)
            ->assertJsonPath('summary.completed_count', 1)
            ->assertJsonPath('summary.no_show_count', 1)
            ->assertJsonPath('summary.total_facilities', 2)
            ->assertJsonPath('summary.active_facilities', 2)
            ->assertJsonPath('summary.verified_facilities', 1)
            ->assertJsonPath('summary.total_groups', 2)
            ->assertJsonPath('summary.completed_revenue', 250)
            ->assertJsonPath('api_summary.total_credentials', 2)
            ->assertJsonPath('api_summary.active_credentials', 2)
            ->assertJsonPath('api_summary.live_credentials', 1)
            ->assertJsonPath('api_summary.sandbox_credentials', 1)
            ->assertJsonPath('api_summary.facilities_with_api_count', 1)
            ->assertJsonPath('api_summary.total_facilities_count', 2)
            ->assertJsonPath('api_summary.api_adoption_rate', 50)
            ->assertJsonPath('api_summary.total_api_requests', 42)
            ->assertJsonPath('api_summary.api_booked_appointments_count', 1)
            ->assertJsonPath('api_summary.avg_latency_ms', 120);

        $facilitiesBreakdown = collect($res->json('facilities_breakdown'))->keyBy('id');
        $this->assertTrue($facilitiesBreakdown[$hospitalA->id]['has_api']);
        $this->assertFalse($facilitiesBreakdown[$clinicB->id]['has_api']);

        // 3. Non-admin users cannot access super admin analytics endpoint
        $this->actingAs($doctorUser)
            ->getJson('/api/admin/analytics')
            ->assertForbidden();
    }
}

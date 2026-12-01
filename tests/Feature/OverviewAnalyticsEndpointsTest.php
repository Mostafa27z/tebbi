<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Prescription;
use App\Models\RoleAssignment;
use App\Models\Specialty;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OverviewAnalyticsEndpointsTest extends TestCase
{
    use RefreshDatabase;

    private Facility $facility;
    private User $facilityAdmin;
    private User $receptionist;
    private User $doctorUser;
    private DoctorProfile $doctorProfile;
    private User $patientUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->facility = Facility::create([
            'name' => 'مستشفى الحبيب - العليا',
            'branch_name' => 'العليا',
            'type' => 'hospital',
            'city' => 'الرياض',
            'district' => 'العليا',
            'address' => 'طريق الملك فهد',
            'is_active' => true,
        ]);

        $specialty = Specialty::create([
            'name_ar' => 'طب وجراحة الأسنان',
            'name_en' => 'Dentistry',
            'icon_slug' => 'dentistry',
        ]);

        $this->facilityAdmin = User::create([
            'name' => 'مدير المستشفى',
            'email' => 'fadmin.ov@tebbi.com',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);
        RoleAssignment::create([
            'user_id' => $this->facilityAdmin->id,
            'role' => 'facility_admin',
            'scope_type' => 'facility',
            'scope_id' => $this->facility->id,
        ]);

        $this->receptionist = User::create([
            'name' => 'موظف استقبال',
            'email' => 'rec.ov@tebbi.com',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);
        RoleAssignment::create([
            'user_id' => $this->receptionist->id,
            'role' => 'receptionist',
            'scope_type' => 'facility',
            'scope_id' => $this->facility->id,
        ]);

        $this->doctorUser = User::create([
            'name' => 'د. عبدالمحسن',
            'email' => 'doc.ov@tebbi.com',
            'role' => 'doctor',
            'password' => bcrypt('password'),
        ]);

        $this->doctorProfile = DoctorProfile::create([
            'user_id' => $this->doctorUser->id,
            'clinic_id' => $this->facility->id,
            'specialty_id' => $specialty->id,
            'title_ar' => 'استشاري أسنان',
            'is_available_today' => true,
            'approval_status' => 'approved',
        ]);

        $this->patientUser = User::create([
            'name' => 'مريض',
            'email' => 'pat.ov@tebbi.com',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);

        // Seed 3 appointments across different days and statuses
        $completedAppt = Appointment::create([
            'booking_reference' => 'TB-OV-01',
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'facility_id' => $this->facility->id,
            'appointment_date' => Carbon::today()->subDays(2)->toDateString(),
            'appointment_time' => '16:00:00',
            'status' => 'completed',
            'payment_status' => 'paid',
            'consultation_fee' => 200,
            'total_amount' => 200,
            'service_name' => 'تنظيف جير',
        ]);

        Prescription::create([
            'appointment_id' => $completedAppt->id,
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'prescription_code' => 'RX-778899',
            'diagnosis' => 'التهاب لثة',
            'medications' => [],
        ]);

        Appointment::create([
            'booking_reference' => 'TB-OV-02',
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'facility_id' => $this->facility->id,
            'appointment_date' => Carbon::today()->subDays(1)->toDateString(),
            'appointment_time' => '17:00:00',
            'status' => 'no_show',
            'consultation_fee' => 150,
            'total_amount' => 150,
            'service_name' => 'كشف عام',
        ]);

        Appointment::create([
            'booking_reference' => 'TB-OV-03',
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'facility_id' => $this->facility->id,
            'appointment_date' => Carbon::today()->toDateString(),
            'appointment_time' => '18:00:00',
            'status' => 'waiting',
            'consultation_fee' => 150,
            'total_amount' => 150,
            'service_name' => 'كشف عام',
        ]);
    }

    public function test_facility_admin_and_receptionist_overview_pages_and_dedicated_json_endpoint(): void
    {
        // Facility Admin Inertia page
        $this->actingAs($this->facilityAdmin)
            ->get('/facility/overview')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('facility/overview')
                ->where('overview.role_view', 'admin')
                ->where('overview.summary.total_appointments', 3)
                ->where('overview.summary.completed_count', 1)
                ->where('overview.summary.no_show_count', 1)
                ->where('overview.summary.waiting_now_count', 1)
                ->where('overview.summary.available_doctors_now', 1)
                ->where('overview.summary.completed_revenue', 200)
            );

        // Facility Admin dedicated JSON API endpoint
        $this->actingAs($this->facilityAdmin)
            ->getJson("/api/facility/overview?facility_id={$this->facility->id}&range=7d")
            ->assertOk()
            ->assertJsonPath('range', '7d')
            ->assertJsonPath('summary.total_appointments', 3)
            ->assertJsonPath('summary.completed_count', 1)
            ->assertJsonPath('summary.no_show_count', 1)
            ->assertJsonCount(7, 'daily_trend')
            ->assertJsonCount(5, 'status_breakdown');

        // Receptionist gets operational overview WITHOUT financial revenue
        $this->actingAs($this->receptionist)
            ->getJson("/api/facility/overview?facility_id={$this->facility->id}&range=all")
            ->assertOk()
            ->assertJsonPath('role_view', 'reception')
            ->assertJsonPath('summary.total_appointments', 3)
            ->assertJsonPath('summary.available_doctors_now', 1)
            ->assertJsonPath('summary.completed_revenue', null)
            ->assertJsonPath('summary.paid_revenue', null);
    }

    public function test_doctor_overview_page_and_dedicated_json_endpoint_are_strictly_scoped(): void
    {
        // Doctor Inertia page
        $this->actingAs($this->doctorUser)
            ->get('/doctor/overview')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('doctor/overview')
                ->where('overview.role_view', 'doctor')
                ->where('overview.summary.total_appointments', 3)
                ->where('overview.summary.completed_count', 1)
                ->where('overview.summary.no_show_count', 1)
                ->where('overview.summary.prescriptions_count', 1)
                ->where('overview.summary.completed_revenue', 200)
            );

        // Doctor dedicated JSON API endpoint
        $this->actingAs($this->doctorUser)
            ->getJson('/api/doctor/overview?range=7d')
            ->assertOk()
            ->assertJsonPath('range', '7d')
            ->assertJsonPath('summary.total_appointments', 3)
            ->assertJsonPath('summary.prescriptions_count', 1)
            ->assertJsonCount(7, 'daily_trend')
            ->assertJsonCount(7, 'weekday_breakdown');

        // Authorization boundaries
        $this->actingAs($this->doctorUser)->get('/facility/overview')->assertForbidden();
        $this->actingAs($this->patientUser)->get('/facility/overview')->assertForbidden();
        $this->actingAs($this->patientUser)->get('/doctor/overview')->assertRedirect();
    }
}

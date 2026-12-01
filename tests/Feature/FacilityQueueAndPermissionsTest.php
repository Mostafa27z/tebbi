<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\DoctorFacility;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\RoleAssignment;
use App\Models\Specialty;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FacilityQueueAndPermissionsTest extends TestCase
{
    use RefreshDatabase;

    private Facility $facility;
    private User $adminUser;
    private User $facilityAdminUser;
    private User $receptionistUser;
    private User $doctorUser;
    private User $patientUser;
    private DoctorProfile $doctorProfile;

    protected function setUp(): void
    {
        parent::setUp();

        $this->facility = Facility::create([
            'name' => 'مستشفى د. سليمان الحبيب - العليا',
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

        $this->adminUser = User::create([
            'name' => 'المشرف العام',
            'email' => 'superadmin.test@tebbi.com',
            'phone' => '+966500000001',
            'role' => 'admin',
            'password' => bcrypt('password'),
        ]);

        $this->facilityAdminUser = User::create([
            'name' => 'مدير المنشأة',
            'email' => 'facilityadmin.test@tebbi.com',
            'phone' => '+966500000002',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);
        RoleAssignment::create([
            'user_id' => $this->facilityAdminUser->id,
            'role' => 'facility_admin',
            'scope_type' => 'facility',
            'scope_id' => $this->facility->id,
        ]);

        $this->receptionistUser = User::create([
            'name' => 'خالد الدوسري (استقبال)',
            'email' => 'reception.test@tebbi.com',
            'phone' => '+966500000004',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);
        RoleAssignment::create([
            'user_id' => $this->receptionistUser->id,
            'role' => 'receptionist',
            'scope_type' => 'facility',
            'scope_id' => $this->facility->id,
        ]);

        $this->doctorUser = User::create([
            'name' => 'د. عبدالمحسن الشمري',
            'email' => 'doctor.perm@tebbi.com',
            'phone' => '+966501112233',
            'role' => 'doctor',
            'password' => bcrypt('password'),
        ]);

        $this->doctorProfile = DoctorProfile::create([
            'user_id' => $this->doctorUser->id,
            'clinic_id' => $this->facility->id,
            'specialty_id' => $specialty->id,
            'title_ar' => 'طبيب استشاري',
            'title_en' => 'Consultant',
            'is_approved' => true,
        ]);

        DoctorFacility::firstOrCreate(
            [
                'doctor_profile_id' => $this->doctorProfile->id,
                'facility_id' => $this->facility->id,
            ],
            [
                'consultation_fee' => 200,
                'is_active' => true,
            ]
        );

        $this->patientUser = User::create([
            'name' => 'مريض تجريبي',
            'email' => 'patient.perm@tebbi.com',
            'phone' => '+966509998877',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);
    }

    public function test_dedicated_queue_endpoints_return_strictly_isolated_appointments(): void
    {
        $yesterday = Carbon::yesterday()->toDateString();
        $today = Carbon::today()->toDateString();
        $tomorrow = Carbon::tomorrow()->toDateString();

        // Past completed appointment
        Appointment::create([
            'booking_reference' => 'TB-PAST-01',
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'facility_id' => $this->facility->id,
            'appointment_date' => $yesterday,
            'appointment_time' => '10:00:00',
            'status' => 'completed',
            'consultation_fee' => 150,
            'total_amount' => 150,
        ]);

        // Future active appointment (no appointment today!)
        Appointment::create([
            'booking_reference' => 'TB-FUTURE-01',
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'facility_id' => $this->facility->id,
            'appointment_date' => $tomorrow,
            'appointment_time' => '14:00:00',
            'status' => 'confirmed',
            'consultation_fee' => 150,
            'total_amount' => 150,
        ]);

        // 1. /api/facility/queue/today -> MUST return 0 appointments (no bleed from past/future!)
        $todayRes = $this->actingAs($this->receptionistUser)
            ->getJson("/api/facility/queue/today?facility_id={$this->facility->id}");
        $todayRes->assertOk()
            ->assertJsonCount(0, 'todayAppointments');

        // 2. /api/facility/queue/active -> MUST return only the active upcoming appointment
        $activeRes = $this->actingAs($this->receptionistUser)
            ->getJson("/api/facility/queue/active?facility_id={$this->facility->id}");
        $activeRes->assertOk()
            ->assertJsonCount(1, 'todayAppointments')
            ->assertJsonPath('todayAppointments.0.booking_reference', 'TB-FUTURE-01');

        // 3. /api/facility/queue/all -> MUST return both past & future appointments
        $allRes = $this->actingAs($this->receptionistUser)
            ->getJson("/api/facility/queue/all?facility_id={$this->facility->id}");
        $allRes->assertOk()
            ->assertJsonCount(2, 'todayAppointments');

        // 4. /api/facility/queue/date/{yesterday} -> MUST return only yesterday's appointment
        $dateRes = $this->actingAs($this->receptionistUser)
            ->getJson("/api/facility/queue/date/{$yesterday}?facility_id={$this->facility->id}");
        $dateRes->assertOk()
            ->assertJsonCount(1, 'todayAppointments')
            ->assertJsonPath('todayAppointments.0.booking_reference', 'TB-PAST-01');

        // 5. Dedicated page routes load cleanly
        $this->actingAs($this->receptionistUser)->get('/facility/dashboard/today')->assertOk();
        $this->actingAs($this->receptionistUser)->get('/facility/dashboard/active')->assertOk();
        $this->actingAs($this->receptionistUser)->get('/facility/dashboard/all')->assertOk();
        $this->actingAs($this->receptionistUser)->get("/facility/dashboard/date/{$today}")->assertOk();
    }

    public function test_receptionist_cannot_access_api_docs_while_facility_admin_can(): void
    {
        $this->actingAs($this->receptionistUser)
            ->get('/facility/api-docs')
            ->assertForbidden();

        $this->actingAs($this->facilityAdminUser)
            ->get('/facility/api-docs')
            ->assertOk();
    }

    public function test_receptionist_and_doctor_cannot_see_or_modify_facility_settings(): void
    {
        // Receptionist profile: no facility management access, badge flag is_receptionist = true
        $this->actingAs($this->receptionistUser)
            ->get('/settings/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/profile')
                ->where('canManageFacility', false)
                ->where('currentFacility', null)
                ->has('facilities', 0)
                ->where('profileUser.is_receptionist', true)
            );

        // Receptionist direct PATCH/DELETE to facility settings -> 403
        $this->actingAs($this->receptionistUser)
            ->patch('/settings/facility', [
                'facility_id' => $this->facility->id,
                'name' => 'اسم غير مصرح',
                'type' => 'hospital',
                'city' => 'الرياض',
            ])
            ->assertForbidden();

        $this->actingAs($this->receptionistUser)
            ->delete('/settings/facility/logo', [
                'facility_id' => $this->facility->id,
            ])
            ->assertForbidden();

        // Doctor profile: no facility management access
        $this->actingAs($this->doctorUser)
            ->get('/settings/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/profile')
                ->where('canManageFacility', false)
                ->where('currentFacility', null)
                ->has('facilities', 0)
            );

        // Doctor direct PATCH/DELETE to facility settings -> 403
        $this->actingAs($this->doctorUser)
            ->patch('/settings/facility', [
                'facility_id' => $this->facility->id,
                'name' => 'اسم من طبيب غير مصرح',
                'type' => 'hospital',
                'city' => 'الرياض',
            ])
            ->assertForbidden();

        $this->actingAs($this->doctorUser)
            ->delete('/settings/facility/logo', [
                'facility_id' => $this->facility->id,
            ])
            ->assertForbidden();

        // Facility Admin & Super Admin CAN still manage facility settings
        $this->actingAs($this->facilityAdminUser)
            ->get('/settings/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/profile')
                ->where('canManageFacility', true)
                ->has('facilities', 1)
            );

        $this->actingAs($this->adminUser)
            ->get('/settings/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/profile')
                ->where('canManageFacility', true)
                ->has('facilities', 1)
            );
    }
}

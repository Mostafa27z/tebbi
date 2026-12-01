<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\RoleAssignment;
use App\Models\Specialty;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SettingsPersistenceAllRolesTest extends TestCase
{
    use RefreshDatabase;

    private Facility $facility;
    private Specialty $specialty;

    protected function setUp(): void
    {
        parent::setUp();

        $this->facility = Facility::create([
            'name' => 'مستشفى التخصصي',
            'branch_name' => 'العليا',
            'type' => 'hospital',
            'city' => 'الرياض',
            'district' => 'العليا',
            'address' => 'طريق الملك فهد',
            'is_active' => true,
        ]);

        $this->specialty = Specialty::create([
            'name_ar' => 'الباطنية',
            'name_en' => 'Internal Medicine',
            'icon_slug' => 'stethoscope',
        ]);
    }

    public function test_all_roles_can_save_and_reload_personal_fields_including_gender_dob_and_clearing(): void
    {
        $receptionist = User::create([
            'name' => 'خالد الدوسري',
            'email' => 'reception.save@tebbi.com',
            'phone' => '+966500000004',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);
        RoleAssignment::create([
            'user_id' => $receptionist->id,
            'role' => 'receptionist',
            'scope_type' => 'facility',
            'scope_id' => $this->facility->id,
        ]);

        // Save all fields (including uppercase email normalization, gender, dob)
        $this->actingAs($receptionist)
            ->patch('/settings/profile', [
                'name' => 'خالد الدوسري المعدل',
                'email' => 'Reception.Save@Tebbi.com',
                'phone' => '+966501234567',
                'national_id' => '1098765432',
                'gender' => 'male',
                'dob' => '1994-05-15',
            ])
            ->assertRedirect(route('profile.edit'));

        $receptionist->refresh();
        $this->assertEquals('خالد الدوسري المعدل', $receptionist->name);
        $this->assertEquals('reception.save@tebbi.com', $receptionist->email);
        $this->assertEquals('+966501234567', $receptionist->phone);
        $this->assertEquals('1098765432', $receptionist->national_id);
        $this->assertEquals('male', $receptionist->gender);
        $this->assertEquals('1994-05-15', $receptionist->dob->format('Y-m-d'));

        // Verify GET /settings/profile returns exact Y-m-d string without timezone drift
        $this->actingAs($receptionist)
            ->get('/settings/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('profileUser.gender', 'male')
                ->where('profileUser.dob', '1994-05-15')
                ->where('profileUser.national_id', '1098765432')
            );

        // Verify clearing nullable fields persists null to DB
        $this->actingAs($receptionist)
            ->patch('/settings/profile', [
                'name' => 'خالد الدوسري المعدل',
                'email' => 'reception.save@tebbi.com',
                'phone' => '',
                'national_id' => '',
                'gender' => '',
                'dob' => '',
            ])
            ->assertRedirect(route('profile.edit'));

        $receptionist->refresh();
        $this->assertNull($receptionist->phone);
        $this->assertNull($receptionist->national_id);
        $this->assertNull($receptionist->gender);
        $this->assertNull($receptionist->dob);
    }

    public function test_doctor_can_save_professional_profile_independently_including_zero_and_nullable_values(): void
    {
        $doctorUser = User::create([
            'name' => 'د. أحمد السالم',
            'email' => 'dr.ahmed.save@tebbi.com',
            'role' => 'doctor',
            'password' => bcrypt('password'),
        ]);

        $doctorProfile = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'clinic_id' => $this->facility->id,
            'specialty_id' => $this->specialty->id,
            'title_ar' => 'طبيب مقيم',
            'subspecialty' => 'قديم',
            'bio' => 'نبذة قديمة',
            'experience_years' => 5,
            'consultation_fee' => 250,
            'waiting_time_minutes' => 15,
            'license_no' => 'OLD-123',
            'slot_auto_confirm_limit' => 2,
            'slot_waitlist_limit' => 3,
        ]);

        // Save via dedicated PATCH /settings/doctor-profile (no email required!)
        $this->actingAs($doctorUser)
            ->patch('/settings/doctor-profile', [
                'title_ar' => 'استشاري أول باطنية',
                'subspecialty' => 'أمراض الكبد والجهاز الهضمي',
                'bio' => 'خبرة سريرية واسعة في المستشفيات التخصصية.',
                'experience_years' => 0,
                'consultation_fee' => 0,
                'waiting_time_minutes' => 25,
                'license_no' => 'SCFHS-998877',
                'slot_auto_confirm_limit' => 4,
                'slot_waitlist_limit' => 0,
            ])
            ->assertRedirect(route('profile.edit'));

        $doctorProfile->refresh();
        $this->assertEquals('استشاري أول باطنية', $doctorProfile->title_ar);
        $this->assertEquals('أمراض الكبد والجهاز الهضمي', $doctorProfile->subspecialty);
        $this->assertEquals('خبرة سريرية واسعة في المستشفيات التخصصية.', $doctorProfile->bio);
        $this->assertEquals(0, $doctorProfile->experience_years);
        $this->assertEquals(0.0, (float) $doctorProfile->consultation_fee);
        $this->assertEquals(25, $doctorProfile->waiting_time_minutes);
        $this->assertEquals('SCFHS-998877', $doctorProfile->license_no);
        $this->assertEquals(4, $doctorProfile->slot_auto_confirm_limit);
        $this->assertEquals(0, $doctorProfile->slot_waitlist_limit);
    }

    public function test_admin_can_save_facility_settings_with_long_google_maps_url(): void
    {
        $admin = User::create([
            'name' => 'مشرف عام',
            'email' => 'admin.facility.save@tebbi.com',
            'role' => 'admin',
            'password' => bcrypt('password'),
        ]);

        $longMapUrl = 'https://www.google.com/maps/place/' . str_repeat('Riyadh-King-Fahd-Road-', 15) . '@24.7135517,46.6752957,17z';
        $this->assertGreaterThan(300, strlen($longMapUrl));

        $this->actingAs($admin)
            ->patch('/settings/facility', [
                'facility_id' => $this->facility->id,
                'name' => 'مستشفى النخبة التخصصي',
                'branch_name' => 'فرع الملك فهد',
                'type' => 'hospital',
                'moh_license_no' => 'MOH-2026-991',
                'city' => 'الرياض',
                'district' => 'العليا',
                'address' => 'شارع التحلية تقاطع الملك فهد',
                'phone' => '920001122',
                'map_url' => $longMapUrl,
            ])
            ->assertRedirect();

        $this->facility->refresh();
        $this->assertEquals('مستشفى النخبة التخصصي', $this->facility->name);
        $this->assertEquals('MOH-2026-991', $this->facility->moh_license_no);
        $this->assertEquals($longMapUrl, $this->facility->map_url);
    }
}

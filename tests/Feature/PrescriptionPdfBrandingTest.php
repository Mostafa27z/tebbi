<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\DoctorFacility;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Group;
use App\Models\Prescription;
use App\Models\Specialty;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrescriptionPdfBrandingTest extends TestCase
{
    use RefreshDatabase;

    public function test_prescription_pdf_renders_hospital_logo_in_header_and_watermark(): void
    {
        $group = Group::create([
            'name_ar' => 'مجموعة سليمان الحبيب الطبية',
            'slug' => 'habib-group',
            'logo_url' => '/storage/facilities/group-logo.png',
            'status' => 'active',
        ]);

        $facility = Facility::create([
            'group_id' => $group->id,
            'name' => 'مستشفى د. سليمان الحبيب - العليا',
            'branch_name' => 'فرع العليا الرئيسي',
            'type' => 'hospital',
            'city' => 'الرياض',
            'district' => 'العليا',
            'moh_license_no' => 'MOH-RYD-998877',
            'logo_url' => '/storage/facilities/olaya-hospital-logo.png',
            'is_active' => true,
        ]);

        $specialty = Specialty::create([
            'name_ar' => 'طب وجراحة الأسنان',
            'name_en' => 'Dentistry',
            'slug' => 'dentistry',
            'icon_slug' => 'tooth',
        ]);

        $doctorUser = User::factory()->create([
            'name' => 'د. عبدالمحسن الشمري',
            'role' => 'doctor',
        ]);

        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'specialty_id' => $specialty->id,
            'clinic_id' => $facility->id,
            'title_ar' => 'استشاري',
            'license_no' => 'SCFHS-554433',
            'consultation_fee' => 200,
            'waiting_time_minutes' => 20,
            'approval_status' => 'approved',
        ]);

        DoctorFacility::firstOrCreate([
            'doctor_profile_id' => $doctor->id,
            'facility_id' => $facility->id,
        ]);

        $patient = User::factory()->create([
            'name' => 'أحمد محمد',
            'role' => 'patient',
        ]);

        $appointment = Appointment::create([
            'booking_reference' => 'TB-RXTEST01',
            'patient_id' => $patient->id,
            'doctor_id' => $doctor->id,
            'facility_id' => $facility->id,
            'appointment_date' => '2026-12-02',
            'appointment_time' => '17:00:00',
            'status' => 'completed',
            'consultation_fee' => 200,
            'total_amount' => 200,
        ]);

        $prescription = Prescription::create([
            'appointment_id' => $appointment->id,
            'doctor_id' => $doctor->id,
            'patient_id' => $patient->id,
            'prescription_code' => 'RX-778899',
            'diagnosis' => 'التهاب اللثة البسيط',
            'medications' => [
                [
                    'name' => 'Augmentin 1g',
                    'dosage' => 'قرص واحد',
                    'frequency' => 'مرتين يومياً',
                    'duration' => '7 أيام',
                    'instructions' => 'بعد الأكل',
                ],
            ],
            'doctor_notes' => 'المضمضة بالماء الدافئ والملح',
        ]);

        $response = $this->actingAs($patient)->get(route('prescriptions.pdf', $prescription));

        $response->assertOk();
        $html = $response->getContent();

        // Hospital logo must appear in BOTH the header logo and the watermark
        $this->assertStringContainsString('class="rx-watermark-logo"', $html);
        $this->assertStringContainsString('class="facility-logo-img"', $html);
        $this->assertSame(2, substr_count($html, '/storage/facilities/olaya-hospital-logo.png'));

        // Real DB columns for licenses & group name must render accurately
        $this->assertStringContainsString('MOH-RYD-998877', $html);
        $this->assertStringContainsString('SCFHS-554433', $html);
        $this->assertStringContainsString('مجموعة سليمان الحبيب الطبية', $html);
    }
}

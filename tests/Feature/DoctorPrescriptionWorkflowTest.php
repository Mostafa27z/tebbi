<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Prescription;
use App\Models\QueueTicket;
use App\Models\Specialty;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DoctorPrescriptionWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $doctorUser;
    private DoctorProfile $doctorProfile;
    private User $patientUser;
    private Facility $facility;
    private Appointment $appointment;

    protected function setUp(): void
    {
        parent::setUp();

        $this->facility = Facility::create([
            'name' => 'مستشفى الدكتور سليمان الحبيب',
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

        $this->doctorUser = User::create([
            'name' => 'د. عبدالمحسن الشمري',
            'email' => 'doctor.presc@tebbi.com',
            'phone' => '+966501693026',
            'role' => 'doctor',
            'password' => bcrypt('password'),
        ]);

        $this->doctorProfile = DoctorProfile::create([
            'user_id' => $this->doctorUser->id,
            'clinic_id' => $this->facility->id,
            'specialty_id' => $specialty->id,
            'title_ar' => 'طبيب استشاري',
            'title_en' => 'Consultant',
            'license_number' => 'SCFHS-202401',
            'is_approved' => true,
        ]);

        $this->patientUser = User::create([
            'name' => 'أحمد المريض',
            'email' => 'patient.presc@tebbi.com',
            'phone' => '+966501112233',
            'role' => 'patient',
            'password' => bcrypt('password'),
        ]);

        $this->appointment = Appointment::create([
            'booking_reference' => 'TB-RX-TEST-001',
            'patient_id' => $this->patientUser->id,
            'doctor_id' => $this->doctorProfile->id,
            'facility_id' => $this->facility->id,
            'appointment_date' => now()->toDateString(),
            'appointment_time' => '17:00:00',
            'status' => 'in_consultation',
            'consultation_fee' => 150,
            'total_amount' => 150,
            'service_name' => 'كشف أسنان',
        ]);

        QueueTicket::create([
            'appointment_id' => $this->appointment->id,
            'facility_id' => $this->facility->id,
            'ticket_number' => 1,
            'status' => 'serving',
        ]);
    }

    public function test_doctor_can_save_consultation_with_structured_medications(): void
    {
        $payload = [
            'diagnosis' => 'التهاب عصب سني حاد',
            'notes' => 'الراحة وتجنب المشروبات الساخنة والباردة.',
            'medications' => [
                [
                    'name' => 'Augmentin 1g',
                    'dose' => 'قرص واحد',
                    'frequency' => 'مرتين يومياً (كل 12 ساعة)',
                    'duration' => 'أسبوع (7 أيام)',
                    'instructions' => 'بعد الأكل مباشرة مع شرب ماء وفير',
                ],
                [
                    'name' => 'Cataflam 50mg',
                    'dose' => 'قرص واحد',
                    'frequency' => 'عند اللزوم / الألم',
                    'duration' => '3 أيام',
                    'instructions' => 'بعد الأكل',
                ],
            ],
        ];

        $response = $this->actingAs($this->doctorUser)
            ->post("/doctor/appointments/{$this->appointment->id}/consultation", $payload);

        $response->assertRedirect();

        $this->appointment->refresh();
        $this->assertEquals('completed', $this->appointment->status);

        $prescription = Prescription::where('appointment_id', $this->appointment->id)->first();
        $this->assertNotNull($prescription);
        $this->assertEquals('التهاب عصب سني حاد', $prescription->diagnosis);
        $this->assertCount(2, $prescription->medications);
        $this->assertEquals('Augmentin 1g', $prescription->medications[0]['name']);
        $this->assertEquals('قرص واحد', $prescription->medications[0]['dose']);
        $this->assertEquals('مرتين يومياً (كل 12 ساعة)', $prescription->medications[0]['frequency']);
        $this->assertEquals('أسبوع (7 أيام)', $prescription->medications[0]['duration']);
        $this->assertEquals('بعد الأكل مباشرة مع شرب ماء وفير', $prescription->medications[0]['instructions']);

        // Check PDF view renders without issues
        $pdfResponse = $this->actingAs($this->doctorUser)
            ->get("/prescriptions/{$prescription->id}/pdf");

        $pdfResponse->assertOk();
        $pdfResponse->assertSee('Augmentin 1g');
        $pdfResponse->assertSee('Cataflam 50mg');
        $pdfResponse->assertSee('مرتين يومياً');
    }

    public function test_doctor_can_end_consultation_without_medications(): void
    {
        $payload = [
            'diagnosis' => 'فحص سريري واستشارة دورية',
            'notes' => 'الحالة ممتازة ولا تستدعي علاجاً دوائياً.',
            'medications' => [],
        ];

        $response = $this->actingAs($this->doctorUser)
            ->post("/doctor/appointments/{$this->appointment->id}/consultation", $payload);

        $response->assertRedirect();

        $this->appointment->refresh();
        $this->assertEquals('completed', $this->appointment->status);

        $prescription = Prescription::where('appointment_id', $this->appointment->id)->first();
        $this->assertNotNull($prescription);
        $this->assertCount(0, $prescription->medications);

        // PDF should show consultation-only notice and NOT fake dummy rows
        $pdfResponse = $this->actingAs($this->doctorUser)
            ->get("/prescriptions/{$prescription->id}/pdf");

        $pdfResponse->assertOk();
        $pdfResponse->assertSee('فحص سريري واستشارة طبية معتمدة (لا تتطلب علاجاً دوائياً)');
    }
}

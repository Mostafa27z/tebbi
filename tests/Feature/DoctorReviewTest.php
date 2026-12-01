<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\DoctorFacility;
use App\Models\DoctorProfile;
use App\Models\DoctorReview;
use App\Models\Facility;
use App\Models\Specialty;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DoctorReviewTest extends TestCase
{
    use RefreshDatabase;

    private function createDoctorAndFacility(): array
    {
        $facility = Facility::create([
            'name' => 'مستشفى الشفاء التخصصي',
            'type' => 'hospital',
            'city' => 'الرياض',
            'is_active' => true,
        ]);

        $specialty = Specialty::create([
            'name_ar' => 'الأسنان',
            'name_en' => 'Dentistry',
            'slug' => 'dentistry',
            'icon_slug' => 'tooth',
        ]);

        $doctorUser = User::factory()->create(['name' => 'د. فيصل الحربي', 'role' => 'doctor']);
        $doctor = DoctorProfile::create([
            'user_id' => $doctorUser->id,
            'specialty_id' => $specialty->id,
            'clinic_id' => $facility->id,
            'title_ar' => 'استشاري',
            'consultation_fee' => 200,
            'waiting_time_minutes' => 20,
            'rating' => 0,
            'review_count' => 0,
            'approval_status' => 'approved',
        ]);

        DoctorFacility::firstOrCreate([
            'doctor_profile_id' => $doctor->id,
            'facility_id' => $facility->id,
        ]);

        return [$facility, $doctor];
    }

    public function test_patient_can_rate_completed_appointment_and_recalculate_doctor_rating(): void
    {
        [$facility, $doctor] = $this->createDoctorAndFacility();

        $patient1 = User::factory()->create(['role' => 'patient']);
        $patient2 = User::factory()->create(['role' => 'patient']);

        $appt1 = Appointment::create([
            'booking_reference' => 'TB-REV001',
            'patient_id' => $patient1->id,
            'doctor_id' => $doctor->id,
            'facility_id' => $facility->id,
            'appointment_date' => Carbon::today()->toDateString(),
            'appointment_time' => '10:00:00',
            'status' => 'completed',
            'consultation_fee' => 200,
            'total_amount' => 200,
        ]);

        $appt2 = Appointment::create([
            'booking_reference' => 'TB-REV002',
            'patient_id' => $patient2->id,
            'doctor_id' => $doctor->id,
            'facility_id' => $facility->id,
            'appointment_date' => Carbon::today()->toDateString(),
            'appointment_time' => '11:00:00',
            'status' => 'completed',
            'consultation_fee' => 200,
            'total_amount' => 200,
        ]);

        // Patient 1 rates 5 stars
        $this->actingAs($patient1)
            ->postJson("/patient/appointments/{$appt1->id}/review", [
                'rating' => 5,
                'comment' => 'طبيب ممتاز ودقيق في الموعد',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('review.rating', 5);

        $doctor->refresh();
        $this->assertEquals(5.0, (float) $doctor->rating);
        $this->assertSame(1, (int) $doctor->review_count);

        // Patient 2 rates 3 stars -> average becomes 4.0 across 2 reviews
        $this->actingAs($patient2)
            ->postJson("/patient/appointments/{$appt2->id}/review", [
                'rating' => 3,
                'comment' => 'جيد',
            ])
            ->assertOk();

        $doctor->refresh();
        $this->assertEquals(4.0, (float) $doctor->rating);
        $this->assertSame(2, (int) $doctor->review_count);

        // Patient 1 updates their own review to 4 stars -> average becomes 3.5, count stays 2
        $this->actingAs($patient1)
            ->postJson("/patient/appointments/{$appt1->id}/review", [
                'rating' => 4,
                'comment' => 'تجربة جيدة جداً',
            ])
            ->assertOk();

        $doctor->refresh();
        $this->assertEquals(3.5, (float) $doctor->rating);
        $this->assertSame(2, (int) $doctor->review_count);
        $this->assertSame(2, DoctorReview::count());

        // Patient portal returns the submitted review & stats
        $portalRes = $this->actingAs($patient1)->get('/patient/portal');
        $portalRes->assertOk();
        $props = $portalRes->viewData('page')['props'];
        $this->assertSame(1, $props['stats']['reviewsCount']);
        $this->assertSame(4, $props['todayAppointment']['review']['rating']);
    }

    public function test_patient_cannot_rate_incomplete_or_other_patients_appointment(): void
    {
        [$facility, $doctor] = $this->createDoctorAndFacility();

        $patient1 = User::factory()->create(['role' => 'patient']);
        $otherPatient = User::factory()->create(['role' => 'patient']);

        $pendingAppt = Appointment::create([
            'booking_reference' => 'TB-REV003',
            'patient_id' => $patient1->id,
            'doctor_id' => $doctor->id,
            'facility_id' => $facility->id,
            'appointment_date' => Carbon::tomorrow()->toDateString(),
            'appointment_time' => '16:00:00',
            'status' => 'confirmed',
            'consultation_fee' => 200,
            'total_amount' => 200,
        ]);

        // Cannot rate non-completed appointment
        $this->actingAs($patient1)
            ->postJson("/patient/appointments/{$pendingAppt->id}/review", ['rating' => 5])
            ->assertStatus(422);

        // Mark completed, then another patient attempts to rate -> 403
        $pendingAppt->update(['status' => 'completed']);

        $this->actingAs($otherPatient)
            ->postJson("/patient/appointments/{$pendingAppt->id}/review", ['rating' => 1])
            ->assertForbidden();
    }
}

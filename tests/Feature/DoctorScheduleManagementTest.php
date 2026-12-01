<?php

namespace Tests\Feature;

use App\Models\DoctorProfile;
use App\Models\DoctorSchedule;
use App\Models\Facility;
use App\Models\Specialty;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DoctorScheduleManagementTest extends TestCase
{
    use RefreshDatabase;

    private Facility $facility;
    private Specialty $specialty;
    private User $doctorUser;
    private DoctorProfile $doctorProfile;
    private User $otherDoctorUser;
    private DoctorProfile $otherDoctorProfile;

    protected function setUp(): void
    {
        parent::setUp();

        $this->facility = Facility::create([
            'name' => 'مستشفى النخبة',
            'branch_name' => 'العليا',
            'type' => 'hospital',
            'city' => 'الرياض',
            'district' => 'العليا',
            'address' => 'طريق الملك فهد',
            'is_active' => true,
        ]);

        $this->specialty = Specialty::create([
            'name_ar' => 'الأسنان',
            'name_en' => 'Dentistry',
            'icon_slug' => 'dentistry',
        ]);

        $this->doctorUser = User::create([
            'name' => 'د. سالم الحربي',
            'email' => 'dr.salem.sched@tebbi.com',
            'role' => 'doctor',
            'password' => bcrypt('password'),
        ]);
        $this->doctorProfile = DoctorProfile::create([
            'user_id' => $this->doctorUser->id,
            'clinic_id' => $this->facility->id,
            'specialty_id' => $this->specialty->id,
            'title_ar' => 'استشاري أسنان',
            'approval_status' => 'approved',
        ]);

        $this->otherDoctorUser = User::create([
            'name' => 'د. آخر',
            'email' => 'dr.other.sched@tebbi.com',
            'role' => 'doctor',
            'password' => bcrypt('password'),
        ]);
        $this->otherDoctorProfile = DoctorProfile::create([
            'user_id' => $this->otherDoctorUser->id,
            'clinic_id' => $this->facility->id,
            'specialty_id' => $this->specialty->id,
            'title_ar' => 'أخصائي',
            'approval_status' => 'approved',
        ]);
    }

    public function test_doctor_can_crud_toggle_copy_shifts_and_prevent_overlap(): void
    {
        // 1. Add morning shift on Sunday (day_of_week = 0)
        $this->actingAs($this->doctorUser)
            ->post('/doctor/schedule/shifts', [
                'day_of_week' => 0,
                'start_time' => '09:00',
                'end_time' => '11:00',
                'slot_duration_minutes' => 30,
                'max_daily_patients' => 15,
                'is_active' => true,
            ])
            ->assertRedirect();

        $shift = DoctorSchedule::where('doctor_profile_id', $this->doctorProfile->id)->first();
        $this->assertNotNull($shift);
        $this->assertEquals(0, $shift->day_of_week);
        $this->assertEquals('09:00:00', $shift->start_time);

        // 2. Reject overlapping shift on Sunday (10:00 - 12:00 overlaps 09:00 - 11:00)
        $this->actingAs($this->doctorUser)
            ->post('/doctor/schedule/shifts', [
                'day_of_week' => 0,
                'start_time' => '10:00',
                'end_time' => '12:00',
                'slot_duration_minutes' => 30,
                'max_daily_patients' => 15,
            ])
            ->assertSessionHasErrors('start_time');

        // 3. Allow non-overlapping evening shift on Sunday (16:00 - 18:00)
        $this->actingAs($this->doctorUser)
            ->post('/doctor/schedule/shifts', [
                'day_of_week' => 0,
                'start_time' => '16:00',
                'end_time' => '18:00',
                'slot_duration_minutes' => 30,
                'max_daily_patients' => 15,
            ])
            ->assertRedirect();

        $this->assertCount(2, DoctorSchedule::where('doctor_profile_id', $this->doctorProfile->id)->get());

        // 4. Schedule page renders real schedules from DB
        $this->actingAs($this->doctorUser)
            ->get('/doctor/schedule')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('doctor/schedule')
                ->has('schedules', 2)
            );

        // 5. Update shift
        $this->actingAs($this->doctorUser)
            ->put("/doctor/schedule/shifts/{$shift->id}", [
                'day_of_week' => 0,
                'start_time' => '09:30',
                'end_time' => '11:30',
                'slot_duration_minutes' => 30,
                'max_daily_patients' => 12,
                'is_active' => true,
            ])
            ->assertRedirect();

        $shift->refresh();
        $this->assertEquals('09:30:00', $shift->start_time);
        $this->assertEquals(12, $shift->max_daily_patients);

        // 6. Toggle shift active status
        $this->actingAs($this->doctorUser)
            ->post("/doctor/schedule/shifts/{$shift->id}/toggle")
            ->assertRedirect();
        $this->assertFalse($shift->refresh()->is_active);

        // 7. Copy Sunday's shifts to Monday (1) & Tuesday (2)
        $this->actingAs($this->doctorUser)
            ->post('/doctor/schedule/copy-day', [
                'source_day' => 0,
                'target_days' => [1, 2],
            ])
            ->assertRedirect();

        $this->assertCount(2, DoctorSchedule::where('doctor_profile_id', $this->doctorProfile->id)->where('day_of_week', 1)->get());
        $this->assertCount(2, DoctorSchedule::where('doctor_profile_id', $this->doctorProfile->id)->where('day_of_week', 2)->get());

        // 8. Another doctor cannot modify or delete this shift
        $this->actingAs($this->otherDoctorUser)
            ->delete("/doctor/schedule/shifts/{$shift->id}")
            ->assertForbidden();

        // 9. Owner doctor can delete shift
        $this->actingAs($this->doctorUser)
            ->delete("/doctor/schedule/shifts/{$shift->id}")
            ->assertRedirect();
        $this->assertDatabaseMissing('doctor_schedules', ['id' => $shift->id]);
    }

    public function test_booked_slots_endpoint_returns_real_doctor_schedule_slots_and_day_off(): void
    {
        // Configure Sunday (0) 09:00-10:00 (30m) + 16:00-17:00 (30m), leave Friday (5) empty
        DoctorSchedule::create([
            'doctor_profile_id' => $this->doctorProfile->id,
            'day_of_week' => 0,
            'start_time' => '09:00:00',
            'end_time' => '10:00:00',
            'slot_duration_minutes' => 30,
            'max_daily_patients' => 10,
            'is_active' => true,
        ]);
        DoctorSchedule::create([
            'doctor_profile_id' => $this->doctorProfile->id,
            'day_of_week' => 0,
            'start_time' => '16:00:00',
            'end_time' => '17:00:00',
            'slot_duration_minutes' => 30,
            'max_daily_patients' => 10,
            'is_active' => true,
        ]);

        $nextSunday = Carbon::today()->next(Carbon::SUNDAY)->toDateString();
        $nextFriday = Carbon::today()->next(Carbon::FRIDAY)->toDateString();

        // Sunday returns real morning & evening slots
        $this->getJson("/api/doctors/{$this->doctorProfile->id}/booked-slots?date={$nextSunday}")
            ->assertOk()
            ->assertJsonPath('has_custom_schedule', true)
            ->assertJsonPath('is_day_off', false)
            ->assertJsonPath('morning_slots', ['09:00 ص', '09:30 ص'])
            ->assertJsonPath('evening_slots', ['04:00 م', '04:30 م']);

        // Friday is marked as day off with zero slots
        $this->getJson("/api/doctors/{$this->doctorProfile->id}/booked-slots?date={$nextFriday}")
            ->assertOk()
            ->assertJsonPath('has_custom_schedule', true)
            ->assertJsonPath('is_day_off', true)
            ->assertJsonCount(0, 'morning_slots')
            ->assertJsonCount(0, 'evening_slots');
    }
}

<?php

namespace App\Services;

use App\Models\DoctorProfile;
use App\Models\DoctorSchedule;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

class DoctorScheduleService
{
    public const DAY_ORDER = [0, 1, 2, 3, 4, 5, 6];

    public const DAY_NAMES_AR = [
        0 => 'الأحد',
        1 => 'الإثنين',
        2 => 'الثلاثاء',
        3 => 'الأربعاء',
        4 => 'الخميس',
        5 => 'الجمعة',
        6 => 'السبت',
    ];

    /**
     * Return all shifts for the doctor grouped/ordered cleanly for UI rendering.
     */
    public function getDoctorSchedules(DoctorProfile $doctor): array
    {
        return DoctorSchedule::where('doctor_profile_id', $doctor->id)
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->get()
            ->map(fn (DoctorSchedule $s) => $this->formatShift($s))
            ->values()
            ->all();
    }

    /**
     * Create a new shift with overlap protection.
     */
    public function createShift(DoctorProfile $doctor, array $data): DoctorSchedule
    {
        $startTime = $this->normalizeTime($data['start_time']);
        $endTime = $this->normalizeTime($data['end_time']);
        $dayOfWeek = (int) $data['day_of_week'];

        $this->assertNoOverlap($doctor->id, $dayOfWeek, $startTime, $endTime);

        return DoctorSchedule::create([
            'doctor_profile_id' => $doctor->id,
            'day_of_week' => $dayOfWeek,
            'start_time' => $startTime,
            'end_time' => $endTime,
            'slot_duration_minutes' => (int) ($data['slot_duration_minutes'] ?? $doctor->waiting_time_minutes ?: 20),
            'max_daily_patients' => (int) ($data['max_daily_patients'] ?? 20),
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
        ]);
    }

    /**
     * Update an existing shift owned by the doctor.
     */
    public function updateShift(DoctorProfile $doctor, DoctorSchedule $schedule, array $data): DoctorSchedule
    {
        $this->assertOwnership($doctor, $schedule);

        $startTime = $this->normalizeTime($data['start_time']);
        $endTime = $this->normalizeTime($data['end_time']);
        $dayOfWeek = (int) $data['day_of_week'];

        $this->assertNoOverlap($doctor->id, $dayOfWeek, $startTime, $endTime, $schedule->id);

        $schedule->update([
            'day_of_week' => $dayOfWeek,
            'start_time' => $startTime,
            'end_time' => $endTime,
            'slot_duration_minutes' => (int) ($data['slot_duration_minutes'] ?? $schedule->slot_duration_minutes),
            'max_daily_patients' => (int) ($data['max_daily_patients'] ?? $schedule->max_daily_patients),
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $schedule->is_active,
        ]);

        return $schedule->refresh();
    }

    /**
     * Toggle active state of a shift owned by the doctor.
     */
    public function toggleShift(DoctorProfile $doctor, DoctorSchedule $schedule): DoctorSchedule
    {
        $this->assertOwnership($doctor, $schedule);
        $schedule->update(['is_active' => !$schedule->is_active]);
        return $schedule->refresh();
    }

    /**
     * Delete a shift owned by the doctor.
     */
    public function deleteShift(DoctorProfile $doctor, DoctorSchedule $schedule): void
    {
        $this->assertOwnership($doctor, $schedule);
        $schedule->delete();
    }

    /**
     * Copy all shifts of one day to multiple target days (replacing target days' shifts).
     */
    public function copyDayToDays(DoctorProfile $doctor, int $sourceDay, array $targetDays): int
    {
        $sourceShifts = DoctorSchedule::where('doctor_profile_id', $doctor->id)
            ->where('day_of_week', $sourceDay)
            ->orderBy('start_time')
            ->get();

        if ($sourceShifts->isEmpty()) {
            throw ValidationException::withMessages([
                'source_day' => 'لا توجد فترات عمل مسجلة في اليوم المصدر لنسخها.',
            ]);
        }

        $cleanTargets = array_values(array_unique(array_filter(
            array_map('intval', $targetDays),
            fn (int $d) => $d >= 0 && $d <= 6 && $d !== $sourceDay
        )));

        if (empty($cleanTargets)) {
            throw ValidationException::withMessages([
                'target_days' => 'يرجى اختيار يوم واحد على الأقل لنسخ المواعيد إليه.',
            ]);
        }

        $copiedCount = 0;
        foreach ($cleanTargets as $targetDay) {
            DoctorSchedule::where('doctor_profile_id', $doctor->id)
                ->where('day_of_week', $targetDay)
                ->delete();

            foreach ($sourceShifts as $shift) {
                DoctorSchedule::create([
                    'doctor_profile_id' => $doctor->id,
                    'doctor_facility_id' => $shift->doctor_facility_id,
                    'day_of_week' => $targetDay,
                    'start_time' => $shift->start_time,
                    'end_time' => $shift->end_time,
                    'slot_duration_minutes' => $shift->slot_duration_minutes,
                    'max_daily_patients' => $shift->max_daily_patients,
                    'is_active' => $shift->is_active,
                ]);
                $copiedCount++;
            }
        }

        return $copiedCount;
    }

    /**
     * Generate bookable Arabic time slots for a specific date from the doctor's real schedule.
     */
    public function resolveSlotsForDate(DoctorProfile $doctor, string $date): array
    {
        $allSchedules = DoctorSchedule::where('doctor_profile_id', $doctor->id)
            ->orderBy('start_time')
            ->get();

        if ($allSchedules->isEmpty()) {
            return [
                'has_custom_schedule' => false,
                'is_day_off' => false,
                'morning_slots' => [],
                'evening_slots' => [],
                'day_shifts' => [],
            ];
        }

        $dayOfWeek = Carbon::parse($date)->dayOfWeek;
        $activeDayShifts = $allSchedules
            ->where('day_of_week', $dayOfWeek)
            ->where('is_active', true)
            ->values();

        if ($activeDayShifts->isEmpty()) {
            return [
                'has_custom_schedule' => true,
                'is_day_off' => true,
                'morning_slots' => [],
                'evening_slots' => [],
                'day_shifts' => [],
            ];
        }

        $morningSlots = [];
        $eveningSlots = [];

        foreach ($activeDayShifts as $shift) {
            $startMin = $this->timeToMinutes($shift->start_time);
            $endMin = $this->timeToMinutes($shift->end_time);
            $step = max(5, min(120, (int) ($shift->slot_duration_minutes ?: 20)));

            for ($cursor = $startMin; $cursor < $endMin; $cursor += $step) {
                $label = $this->minutesToArabicTime($cursor);
                if ($cursor < 13 * 60) {
                    $morningSlots[] = $label;
                } else {
                    $eveningSlots[] = $label;
                }
            }
        }

        return [
            'has_custom_schedule' => true,
            'is_day_off' => false,
            'morning_slots' => array_values(array_unique($morningSlots)),
            'evening_slots' => array_values(array_unique($eveningSlots)),
            'day_shifts' => $activeDayShifts->map(fn (DoctorSchedule $s) => $this->formatShift($s))->all(),
        ];
    }

    public function formatShift(DoctorSchedule $schedule): array
    {
        $startHm = substr((string) $schedule->start_time, 0, 5);
        $endHm = substr((string) $schedule->end_time, 0, 5);
        $startMin = $this->timeToMinutes($startHm);
        $endMin = $this->timeToMinutes($endHm);
        $step = max(5, (int) ($schedule->slot_duration_minutes ?: 20));
        $slotsCount = $endMin > $startMin ? (int) ceil(($endMin - $startMin) / $step) : 0;

        $periodLabel = match (true) {
            $endMin <= 13 * 60 => 'الفترة الصباحية',
            $startMin >= 13 * 60 => 'الفترة المسائية',
            default => 'فترة ممتدة (صباحي ومسائي)',
        };

        return [
            'id' => $schedule->id,
            'day_of_week' => (int) $schedule->day_of_week,
            'day_name' => self::DAY_NAMES_AR[(int) $schedule->day_of_week] ?? '',
            'start_time' => $startHm,
            'end_time' => $endHm,
            'start_formatted' => $this->minutesToArabicTime($startMin),
            'end_formatted' => $this->minutesToArabicTime($endMin),
            'slot_duration_minutes' => (int) $schedule->slot_duration_minutes,
            'max_daily_patients' => (int) $schedule->max_daily_patients,
            'is_active' => (bool) $schedule->is_active,
            'period_label' => $periodLabel,
            'slots_count' => $slotsCount,
        ];
    }

    private function assertOwnership(DoctorProfile $doctor, DoctorSchedule $schedule): void
    {
        if ((int) $schedule->doctor_profile_id !== (int) $doctor->id) {
            abort(403, 'غير مصرح لك بتعديل جدول عمل يخص طبيباً آخر.');
        }
    }

    private function assertNoOverlap(
        int $doctorId,
        int $dayOfWeek,
        string $startTime,
        string $endTime,
        ?int $ignoreId = null
    ): void {
        $newStart = $this->timeToMinutes($startTime);
        $newEnd = $this->timeToMinutes($endTime);

        if ($newEnd <= $newStart) {
            throw ValidationException::withMessages([
                'end_time' => 'يجب أن يكون وقت نهاية الفترة بعد وقت البداية.',
            ]);
        }

        $existingShifts = DoctorSchedule::where('doctor_profile_id', $doctorId)
            ->where('day_of_week', $dayOfWeek)
            ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->get();

        foreach ($existingShifts as $shift) {
            $existStart = $this->timeToMinutes($shift->start_time);
            $existEnd = $this->timeToMinutes($shift->end_time);

            if ($newStart < $existEnd && $newEnd > $existStart) {
                throw ValidationException::withMessages([
                    'start_time' => 'تتداخل هذه الفترة مع فترة عمل أخرى مسجلة في نفس اليوم.',
                ]);
            }
        }
    }

    private function normalizeTime(string $time): string
    {
        $parts = explode(':', trim($time));
        $h = str_pad((string) ((int) ($parts[0] ?? 0)), 2, '0', STR_PAD_LEFT);
        $m = str_pad((string) ((int) ($parts[1] ?? 0)), 2, '0', STR_PAD_LEFT);
        return "{$h}:{$m}:00";
    }

    private function timeToMinutes(string $time): int
    {
        $parts = explode(':', trim($time));
        return ((int) ($parts[0] ?? 0)) * 60 + ((int) ($parts[1] ?? 0));
    }

    private function minutesToArabicTime(int $totalMinutes): string
    {
        $wrapped = (($totalMinutes % 1440) + 1440) % 1440;
        $h24 = intdiv($wrapped, 60);
        $m = $wrapped % 60;
        $period = $h24 >= 12 ? 'م' : 'ص';
        $h12 = $h24 % 12;
        if ($h12 === 0) {
            $h12 = 12;
        }
        return sprintf('%02d:%02d %s', $h12, $m, $period);
    }
}

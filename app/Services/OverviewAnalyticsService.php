<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Prescription;
use App\Models\RoleAssignment;
use App\Models\Specialty;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class OverviewAnalyticsService
{
    private const ARABIC_DAYS = [
        0 => 'الأحد',
        1 => 'الإثنين',
        2 => 'الثلاثاء',
        3 => 'الأربعاء',
        4 => 'الخميس',
        5 => 'الجمعة',
        6 => 'السبت',
    ];

    /**
     * Normalize requested range filter.
     */
    public function normalizeRange(?string $range): string
    {
        return in_array($range, ['7d', '14d', '30d', 'all'], true) ? $range : 'all';
    }

    /**
     * Resolve start date for range filter (null means all-time).
     */
    private function resolveStartDate(string $range): ?Carbon
    {
        $today = Carbon::today();
        return match ($range) {
            '7d' => $today->copy()->subDays(6),
            '14d' => $today->copy()->subDays(13),
            '30d' => $today->copy()->subDays(29),
            default => null,
        };
    }

    /**
     * Build complete overview analytics payload for a Facility (Admin or Reception view).
     */
    public function buildFacilityOverview(Facility $facility, string $range, bool $canManageFacility): array
    {
        $range = $this->normalizeRange($range);
        $startDate = $this->resolveStartDate($range);
        $today = Carbon::today();

        // 1. Base appointment query scoped strictly to facility & optional range
        $baseQuery = Appointment::where('facility_id', $facility->id);
        if ($startDate) {
            $baseQuery->whereDate('appointment_date', '>=', $startDate->toDateString());
        }

        // Single fast aggregated SQL query for all counts & totals
        $agg = (clone $baseQuery)->selectRaw("
            COUNT(*) as total_appointments,
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
            SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
            SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count,
            SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting_count,
            SUM(CASE WHEN status = 'in_consultation' THEN 1 ELSE 0 END) as in_consultation_count,
            SUM(CASE WHEN status IN ('booked', 'confirmed') THEN 1 ELSE 0 END) as confirmed_upcoming_count,
            SUM(CASE WHEN status IN ('booked', 'confirmed', 'waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_count,
            SUM(CASE WHEN status = 'completed' THEN COALESCE(total_amount, consultation_fee, 0) ELSE 0 END) as completed_revenue,
            SUM(CASE WHEN payment_status = 'paid' THEN COALESCE(total_amount, consultation_fee, 0) ELSE 0 END) as paid_revenue
        ")->first();

        // Live real-time snapshot (today + active lobby regardless of range)
        $liveNow = Appointment::where('facility_id', $facility->id)
            ->selectRaw("
                SUM(CASE WHEN DATE(appointment_date) = ? THEN 1 ELSE 0 END) as today_total,
                SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting_now,
                SUM(CASE WHEN status = 'in_consultation' THEN 1 ELSE 0 END) as in_consultation_now
            ", [$today->toDateString()])
            ->first();

        $total = (int) ($agg->total_appointments ?? 0);
        $completed = (int) ($agg->completed_count ?? 0);
        $noShow = (int) ($agg->no_show_count ?? 0);
        $cancelled = (int) ($agg->cancelled_count ?? 0);
        $waiting = (int) ($agg->waiting_count ?? 0);
        $inConsult = (int) ($agg->in_consultation_count ?? 0);
        $confirmedUpcoming = (int) ($agg->confirmed_upcoming_count ?? 0);
        $activeCount = (int) ($agg->active_count ?? 0);

        $completionRate = $total > 0 ? round(($completed / $total) * 100, 1) : 0.0;
        $noShowRate = $total > 0 ? round(($noShow / $total) * 100, 1) : 0.0;

        // 2. Doctors at this facility (presence + performance)
        $doctors = DoctorProfile::where(function ($q) use ($facility) {
            $q->where('clinic_id', $facility->id)
                ->orWhereHas('doctorFacilities', fn ($df) => $df->where('facility_id', $facility->id));
        })
            ->with(['user:id,name,avatar', 'specialty:id,name_ar'])
            ->get();

        $doctorIds = $doctors->pluck('id')->all();
        $totalDoctors = $doctors->count();
        $availableDoctorsNow = $doctors->where('is_available_today', true)->count();

        $doctorStatsMap = (clone $baseQuery)
            ->selectRaw("
                doctor_id,
                COUNT(*) as total_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
                SUM(CASE WHEN status IN ('waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_now
            ")
            ->groupBy('doctor_id')
            ->get()
            ->keyBy('doctor_id');

        $doctorsPerformance = $doctors->map(function (DoctorProfile $doc) use ($doctorStatsMap, $total) {
            $stat = $doctorStatsMap->get($doc->id);
            $docTotal = (int) ($stat->total_count ?? 0);
            return [
                'id' => $doc->id,
                'name' => $doc->user?->name ?? 'طبيب',
                'avatar' => $doc->user?->avatar,
                'specialty' => $doc->specialty?->name_ar ?? 'عيادة عامة',
                'is_available_today' => (bool) $doc->is_available_today,
                'total_appointments' => $docTotal,
                'completed_count' => (int) ($stat->completed_count ?? 0),
                'no_show_count' => (int) ($stat->no_show_count ?? 0),
                'active_now' => (int) ($stat->active_now ?? 0),
                'share_percentage' => $total > 0 ? round(($docTotal / $total) * 100, 1) : 0.0,
            ];
        })->sortByDesc('total_appointments')->values()->all();

        // 3. Specialties distribution
        $facilitySettings = is_array($facility->settings) ? $facility->settings : [];
        $configuredSpecIds = $facilitySettings['specialty_ids'] ?? [];
        $doctorSpecIds = $doctors->pluck('specialty_id')->filter()->unique()->all();
        $allSpecIds = array_values(array_unique(array_merge($configuredSpecIds, $doctorSpecIds)));
        $specialties = !empty($allSpecIds)
            ? Specialty::whereIn('id', $allSpecIds)->get()->keyBy('id')
            : collect();

        $specCountMap = [];
        foreach ($doctorsPerformance as $dp) {
            $docObj = $doctors->firstWhere('id', $dp['id']);
            $specId = $docObj?->specialty_id;
            if (!$specId) continue;
            if (!isset($specCountMap[$specId])) {
                $specCountMap[$specId] = [
                    'id' => $specId,
                    'name' => $specialties->get($specId)?->name_ar ?? $dp['specialty'],
                    'doctors_count' => 0,
                    'appointments_count' => 0,
                ];
            }
            $specCountMap[$specId]['doctors_count'] += 1;
            $specCountMap[$specId]['appointments_count'] += $dp['total_appointments'];
        }
        $specialtiesBreakdown = collect($specCountMap)
            ->map(function ($row) use ($total) {
                $row['share_percentage'] = $total > 0 ? round(($row['appointments_count'] / $total) * 100, 1) : 0.0;
                return $row;
            })
            ->sortByDesc('appointments_count')
            ->values()
            ->all();

        $receptionistsCount = RoleAssignment::where('scope_type', 'facility')
            ->where('scope_id', $facility->id)
            ->where('role', 'receptionist')
            ->count();

        // 4. Daily Trend Chart Series
        $dailyTrend = $this->buildDailyTrend(
            Appointment::where('facility_id', $facility->id),
            $range
        );

        // 5. Status Breakdown for Donut Chart
        $statusBreakdown = $this->buildStatusBreakdown(
            $total,
            $completed,
            $waiting + $inConsult,
            $confirmedUpcoming,
            $noShow,
            $cancelled
        );

        return [
            'range' => $range,
            'role_view' => $canManageFacility ? 'admin' : 'reception',
            'summary' => [
                'total_appointments' => $total,
                'completed_count' => $completed,
                'no_show_count' => $noShow,
                'cancelled_count' => $cancelled,
                'active_upcoming_count' => $activeCount,
                'waiting_now_count' => (int) ($liveNow->waiting_now ?? 0),
                'in_consultation_now_count' => (int) ($liveNow->in_consultation_now ?? 0),
                'today_total' => (int) ($liveNow->today_total ?? 0),
                'completion_rate' => $completionRate,
                'no_show_rate' => $noShowRate,
                'total_doctors' => $totalDoctors,
                'available_doctors_now' => $availableDoctorsNow,
                'total_specialties' => max(count($allSpecIds), count($specialtiesBreakdown)),
                'total_receptionists' => $receptionistsCount,
                'completed_revenue' => $canManageFacility ? round((float) ($agg->completed_revenue ?? 0), 2) : null,
                'paid_revenue' => $canManageFacility ? round((float) ($agg->paid_revenue ?? 0), 2) : null,
            ],
            'daily_trend' => $dailyTrend,
            'status_breakdown' => $statusBreakdown,
            'doctors_performance' => $doctorsPerformance,
            'specialties_breakdown' => $specialtiesBreakdown,
            'generated_at' => Carbon::now()->format('h:i:s A'),
        ];
    }

    /**
     * Build complete overview analytics payload for a Doctor.
     */
    public function buildDoctorOverview(DoctorProfile $doctor, string $range): array
    {
        $range = $this->normalizeRange($range);
        $startDate = $this->resolveStartDate($range);
        $today = Carbon::today();

        $baseQuery = Appointment::where('doctor_id', $doctor->id);
        if ($startDate) {
            $baseQuery->whereDate('appointment_date', '>=', $startDate->toDateString());
        }

        $agg = (clone $baseQuery)->selectRaw("
            COUNT(*) as total_appointments,
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
            SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
            SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count,
            SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting_count,
            SUM(CASE WHEN status = 'in_consultation' THEN 1 ELSE 0 END) as in_consultation_count,
            SUM(CASE WHEN status IN ('booked', 'confirmed') THEN 1 ELSE 0 END) as confirmed_upcoming_count,
            SUM(CASE WHEN status IN ('booked', 'confirmed', 'waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_count,
            SUM(CASE WHEN status = 'completed' THEN COALESCE(total_amount, consultation_fee, 0) ELSE 0 END) as completed_revenue
        ")->first();

        $liveNow = Appointment::where('doctor_id', $doctor->id)
            ->selectRaw("
                SUM(CASE WHEN DATE(appointment_date) = ? THEN 1 ELSE 0 END) as today_total,
                SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting_now,
                SUM(CASE WHEN status = 'in_consultation' THEN 1 ELSE 0 END) as in_consultation_now
            ", [$today->toDateString()])
            ->first();

        $prescriptionsQuery = Prescription::where('doctor_id', $doctor->id);
        if ($startDate) {
            $prescriptionsQuery->whereDate('created_at', '>=', $startDate->toDateString());
        }
        $prescriptionsCount = $prescriptionsQuery->count();

        $total = (int) ($agg->total_appointments ?? 0);
        $completed = (int) ($agg->completed_count ?? 0);
        $noShow = (int) ($agg->no_show_count ?? 0);
        $cancelled = (int) ($agg->cancelled_count ?? 0);
        $waiting = (int) ($agg->waiting_count ?? 0);
        $inConsult = (int) ($agg->in_consultation_count ?? 0);
        $confirmedUpcoming = (int) ($agg->confirmed_upcoming_count ?? 0);
        $activeCount = (int) ($agg->active_count ?? 0);

        $completionRate = $total > 0 ? round(($completed / $total) * 100, 1) : 0.0;
        $noShowRate = $total > 0 ? round(($noShow / $total) * 100, 1) : 0.0;

        // Top booked services for this doctor
        $servicesRows = (clone $baseQuery)
            ->selectRaw("
                COALESCE(NULLIF(service_name, ''), 'كشف استشاري عام') as service_label,
                COUNT(*) as total_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'completed' THEN COALESCE(total_amount, consultation_fee, 0) ELSE 0 END) as revenue
            ")
            ->groupBy('service_label')
            ->orderByDesc('total_count')
            ->take(6)
            ->get();

        $servicesBreakdown = $servicesRows->map(function ($row) use ($total) {
            $cnt = (int) $row->total_count;
            return [
                'name' => (string) $row->service_label,
                'count' => $cnt,
                'completed_count' => (int) $row->completed_count,
                'revenue' => round((float) $row->revenue, 2),
                'share_percentage' => $total > 0 ? round(($cnt / $total) * 100, 1) : 0.0,
            ];
        })->values()->all();

        // Weekday distribution (portable across MySQL & SQLite)
        $datesForWeekdays = (clone $baseQuery)->pluck('appointment_date');
        $weekdayCounts = array_fill(0, 7, 0);
        foreach ($datesForWeekdays as $dt) {
            if (!$dt) continue;
            $dow = Carbon::parse($dt)->dayOfWeek;
            $weekdayCounts[$dow] = ($weekdayCounts[$dow] ?? 0) + 1;
        }
        $maxWeekday = max(1, max($weekdayCounts));
        $weekdayBreakdown = [];
        // Order Saturday -> Friday (Arabic week)
        foreach ([6, 0, 1, 2, 3, 4, 5] as $dow) {
            $cnt = $weekdayCounts[$dow];
            $weekdayBreakdown[] = [
                'day_of_week' => $dow,
                'name' => self::ARABIC_DAYS[$dow],
                'count' => $cnt,
                'share_percentage' => $total > 0 ? round(($cnt / $total) * 100, 1) : 0.0,
                'bar_percentage' => $cnt > 0 ? max(8, round(($cnt / $maxWeekday) * 100, 1)) : 0.0,
            ];
        }

        $dailyTrend = $this->buildDailyTrend(
            Appointment::where('doctor_id', $doctor->id),
            $range
        );

        $statusBreakdown = $this->buildStatusBreakdown(
            $total,
            $completed,
            $waiting + $inConsult,
            $confirmedUpcoming,
            $noShow,
            $cancelled
        );

        return [
            'range' => $range,
            'role_view' => 'doctor',
            'summary' => [
                'total_appointments' => $total,
                'completed_count' => $completed,
                'no_show_count' => $noShow,
                'cancelled_count' => $cancelled,
                'active_upcoming_count' => $activeCount,
                'waiting_now_count' => (int) ($liveNow->waiting_now ?? 0),
                'in_consultation_now_count' => (int) ($liveNow->in_consultation_now ?? 0),
                'today_total' => (int) ($liveNow->today_total ?? 0),
                'prescriptions_count' => $prescriptionsCount,
                'completion_rate' => $completionRate,
                'no_show_rate' => $noShowRate,
                'completed_revenue' => round((float) ($agg->completed_revenue ?? 0), 2),
                'active_services_count' => $doctor->services()->where('is_active', true)->count(),
            ],
            'daily_trend' => $dailyTrend,
            'status_breakdown' => $statusBreakdown,
            'services_breakdown' => $servicesBreakdown,
            'weekday_breakdown' => $weekdayBreakdown,
            'generated_at' => Carbon::now()->format('h:i:s A'),
        ];
    }

    /**
     * Build daily trend series (works seamlessly on both MySQL and SQLite).
     */
    private function buildDailyTrend($query, string $range): array
    {
        $daysCount = match ($range) {
            '7d' => 7,
            '14d' => 14,
            '30d' => 30,
            default => 14, // For 'all', display the last 14 days (or most recent active window)
        };

        $today = Carbon::today();
        $start = $today->copy()->subDays($daysCount - 1);

        // If 'all' has appointments outside the last 14 days, include up to 14 most recent dates with data
        if ($range === 'all') {
            $recentDates = (clone $query)
                ->selectRaw("DATE(appointment_date) as day_date, COUNT(*) as total_count,
                    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                    SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
                    SUM(CASE WHEN status IN ('booked', 'confirmed', 'waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_count")
                ->groupBy('day_date')
                ->orderByDesc('day_date')
                ->take(14)
                ->get()
                ->reverse()
                ->values();

            if ($recentDates->isNotEmpty()) {
                return $recentDates->map(function ($row) {
                    $dt = Carbon::parse($row->day_date);
                    return [
                        'date' => $dt->toDateString(),
                        'label' => $dt->format('m/d'),
                        'day_name' => self::ARABIC_DAYS[$dt->dayOfWeek] ?? '',
                        'total' => (int) $row->total_count,
                        'completed' => (int) $row->completed_count,
                        'no_show' => (int) $row->no_show_count,
                        'active' => (int) $row->active_count,
                    ];
                })->all();
            }
        }

        $grouped = (clone $query)
            ->whereDate('appointment_date', '>=', $start->toDateString())
            ->whereDate('appointment_date', '<=', $today->toDateString())
            ->selectRaw("DATE(appointment_date) as day_date, COUNT(*) as total_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
                SUM(CASE WHEN status IN ('booked', 'confirmed', 'waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_count")
            ->groupBy('day_date')
            ->get()
            ->keyBy('day_date');

        $series = [];
        for ($i = 0; $i < $daysCount; $i++) {
            $dt = $start->copy()->addDays($i);
            $key = $dt->toDateString();
            $row = $grouped->get($key);
            $series[] = [
                'date' => $key,
                'label' => $dt->format('m/d'),
                'day_name' => self::ARABIC_DAYS[$dt->dayOfWeek] ?? '',
                'total' => (int) ($row->total_count ?? 0),
                'completed' => (int) ($row->completed_count ?? 0),
                'no_show' => (int) ($row->no_show_count ?? 0),
                'active' => (int) ($row->active_count ?? 0),
            ];
        }

        return $series;
    }

    private function buildStatusBreakdown(
        int $total,
        int $completed,
        int $inProgress,
        int $confirmedUpcoming,
        int $noShow,
        int $cancelled
    ): array {
        $items = [
            ['key' => 'completed', 'label' => 'كشوفات مكتملة', 'count' => $completed, 'color' => '#059669'],
            ['key' => 'in_progress', 'label' => 'بالانتظار وقيد الكشف', 'count' => $inProgress, 'color' => '#005ab5'],
            ['key' => 'confirmed', 'label' => 'حجوزات مؤكدة قادمة', 'count' => $confirmedUpcoming, 'color' => '#6366f1'],
            ['key' => 'no_show', 'label' => 'لم يحضر (غائب)', 'count' => $noShow, 'color' => '#f59e0b'],
            ['key' => 'cancelled', 'label' => 'ملغية', 'count' => $cancelled, 'color' => '#ef4444'],
        ];

        return array_map(function ($item) use ($total) {
            $item['percentage'] = $total > 0 ? round(($item['count'] / $total) * 100, 1) : 0.0;
            return $item;
        }, $items);
    }
}

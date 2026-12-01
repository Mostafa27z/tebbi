<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\ConnectApiLog;
use App\Models\ConnectAppointmentLink;
use App\Models\ConnectCredential;
use App\Models\ConnectUsageDaily;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Group;
use App\Models\Prescription;
use App\Models\RoleAssignment;
use App\Models\Specialty;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AdminPlatformAnalyticsService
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

    public function normalizeRange(?string $range): string
    {
        return in_array($range, ['7d', '14d', '30d', 'all'], true) ? $range : 'all';
    }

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
     * Build 100% real, aggregated platform-wide analytics for the Super Admin.
     */
    public function buildPlatformOverview(string $range = 'all'): array
    {
        $range = $this->normalizeRange($range);
        $startDate = $this->resolveStartDate($range);
        $today = Carbon::today();

        // 1. Platform-wide Appointments Aggregation (scoped by range)
        $apptBase = Appointment::query();
        if ($startDate) {
            $apptBase->whereDate('appointment_date', '>=', $startDate->toDateString());
        }

        $apptAgg = (clone $apptBase)->selectRaw("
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

        $liveNow = Appointment::selectRaw("
            SUM(CASE WHEN DATE(appointment_date) = ? THEN 1 ELSE 0 END) as today_total,
            SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting_now,
            SUM(CASE WHEN status = 'in_consultation' THEN 1 ELSE 0 END) as in_consultation_now
        ", [$today->toDateString()])->first();

        $totalAppointments = (int) ($apptAgg->total_appointments ?? 0);
        $completedCount = (int) ($apptAgg->completed_count ?? 0);
        $noShowCount = (int) ($apptAgg->no_show_count ?? 0);
        $cancelledCount = (int) ($apptAgg->cancelled_count ?? 0);
        $waitingCount = (int) ($apptAgg->waiting_count ?? 0);
        $inConsultCount = (int) ($apptAgg->in_consultation_count ?? 0);
        $confirmedUpcomingCount = (int) ($apptAgg->confirmed_upcoming_count ?? 0);
        $activeUpcomingCount = (int) ($apptAgg->active_count ?? 0);

        $completionRate = $totalAppointments > 0 ? round(($completedCount / $totalAppointments) * 100, 1) : 0.0;
        $noShowRate = $totalAppointments > 0 ? round(($noShowCount / $totalAppointments) * 100, 1) : 0.0;

        // 2. Prescriptions & Users
        $prescriptionsQuery = Prescription::query();
        if ($startDate) {
            $prescriptionsQuery->whereDate('created_at', '>=', $startDate->toDateString());
        }
        $prescriptionsCount = (int) $prescriptionsQuery->count();
        $totalPatients = (int) User::where('role', 'patient')->count();

        // 3. Facilities, Groups, Doctors, Staff & Compliance
        $facilities = Facility::with(['group:id,name_ar'])
            ->withCount('doctorProfiles')
            ->get();

        $totalFacilities = $facilities->count();
        $activeFacilities = $facilities->where('is_active', true)->count();
        $verifiedFacilities = $facilities->where('is_verified', true)->count();
        $hospitalsCount = $facilities->where('type', 'hospital')->count();
        $clinicsCount = $totalFacilities - $hospitalsCount;

        $totalGroups = (int) Group::count();
        $totalSpecialties = (int) Specialty::count();

        $doctorAgg = DoctorProfile::selectRaw("
            COUNT(*) as total_doctors,
            SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved_doctors,
            SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) as pending_doctors,
            SUM(CASE WHEN is_available_today = 1 THEN 1 ELSE 0 END) as available_now,
            AVG(CASE WHEN waiting_time_minutes > 0 THEN waiting_time_minutes ELSE NULL END) as avg_wait
        ")->first();

        $totalDoctors = (int) ($doctorAgg->total_doctors ?? 0);
        $approvedDoctors = (int) ($doctorAgg->approved_doctors ?? 0);
        $pendingDoctors = (int) ($doctorAgg->pending_doctors ?? 0);
        $availableDoctorsNow = (int) ($doctorAgg->available_now ?? 0);

        $complianceRateText = ($totalFacilities > 0 && $totalDoctors > 0)
            ? round(((($verifiedFacilities / $totalFacilities) * 0.5) + (($availableDoctorsNow / $totalDoctors) * 0.5)) * 100, 1) . '%'
            : 'لا توجد سجلات حتى الآن';

        $avgWaitRaw = $doctorAgg->avg_wait ?? null;
        $avgWaitingTimeText = ($totalDoctors > 0 && $avgWaitRaw !== null)
            ? (int) round((float) $avgWaitRaw) . ' دقيقة'
            : 'لا توجد سجلات حتى الآن';

        $staffAgg = RoleAssignment::selectRaw("
            COUNT(*) as total_assignments,
            SUM(CASE WHEN role = 'receptionist' THEN 1 ELSE 0 END) as receptionists_count,
            SUM(CASE WHEN role IN ('facility_admin', 'group_admin') THEN 1 ELSE 0 END) as managers_count
        ")->first();

        // 4. Connect API Adoption, Usage, Latency & External Bookings
        $apiData = $this->buildApiAnalytics($facilities, $startDate);
        $apiFacilityIdsMap = array_flip($apiData['connected_facility_ids']);

        // 5. Daily Trend (reuses DailyTrendPoint[] shape for DailyTrendChart)
        $dailyTrend = $this->buildDailyTrend($apptBase, $range, $startDate);

        // 6. Status Distribution Donut Slices
        $statusBreakdown = $this->buildStatusBreakdown(
            $totalAppointments,
            $completedCount,
            $waitingCount + $inConsultCount,
            $confirmedUpcomingCount,
            $noShowCount,
            $cancelledCount
        );

        // 7. Per-Facility Real Performance Breakdown
        $facilityStats = (clone $apptBase)
            ->selectRaw("
                facility_id,
                COUNT(*) as total_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
                SUM(CASE WHEN status IN ('waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_now,
                SUM(CASE WHEN status = 'completed' THEN COALESCE(total_amount, consultation_fee, 0) ELSE 0 END) as revenue
            ")
            ->groupBy('facility_id')
            ->get()
            ->keyBy('facility_id');

        $facilitiesBreakdown = $facilities->map(function (Facility $facility) use ($facilityStats, $apiFacilityIdsMap) {
            $stat = $facilityStats->get($facility->id);
            $fTotal = (int) ($stat->total_count ?? 0);
            $fCompleted = (int) ($stat->completed_count ?? 0);
            $fNoShow = (int) ($stat->no_show_count ?? 0);
            $fActiveNow = (int) ($stat->active_now ?? 0);
            $fRevenue = round((float) ($stat->revenue ?? 0), 2);
            $fCompletionRate = $fTotal > 0 ? round(($fCompleted / $fTotal) * 100, 1) : 0.0;

            return [
                'id' => $facility->id,
                'name' => $facility->name,
                'branch_name' => $facility->branch_name,
                'group_name' => $facility->group?->name_ar,
                'city' => $facility->city,
                'type' => $facility->type ?: 'clinic',
                'logo_url' => $facility->logo_url,
                'is_active' => (bool) $facility->is_active,
                'is_verified' => (bool) $facility->is_verified,
                'has_api' => isset($apiFacilityIdsMap[$facility->id]),
                'doctors_count' => (int) $facility->doctor_profiles_count,
                'total_appointments' => $fTotal,
                'completed_count' => $fCompleted,
                'no_show_count' => $fNoShow,
                'active_now' => $fActiveNow,
                'completion_rate' => $fCompletionRate,
                'revenue' => $fRevenue,
            ];
        })
            ->sortByDesc('total_appointments')
            ->values()
            ->all();

        // 8. Specialties Breakdown (Real Appointments + Doctors Count)
        $specCounts = (clone $apptBase)
            ->join('doctor_profiles', 'appointments.doctor_id', '=', 'doctor_profiles.id')
            ->selectRaw('doctor_profiles.specialty_id, COUNT(appointments.id) as appt_count')
            ->groupBy('doctor_profiles.specialty_id')
            ->pluck('appt_count', 'specialty_id');

        $specialtiesBreakdown = Specialty::withCount('doctorProfiles')
            ->get()
            ->map(function (Specialty $s) use ($specCounts, $totalAppointments, $totalDoctors) {
                $appts = (int) ($specCounts[$s->id] ?? 0);
                $docs = (int) $s->doctor_profiles_count;
                $share = $totalAppointments > 0
                    ? round(($appts / $totalAppointments) * 100, 1)
                    : ($totalDoctors > 0 ? round(($docs / $totalDoctors) * 100, 1) : 0.0);

                return [
                    'id' => $s->id,
                    'name' => $s->name_ar,
                    'doctors_count' => $docs,
                    'appointments_count' => $appts,
                    'share_percentage' => $share,
                ];
            })
            ->filter(fn ($row) => $row['appointments_count'] > 0 || $row['doctors_count'] > 0)
            ->sortByDesc(fn ($row) => [$row['appointments_count'], $row['doctors_count']])
            ->take(8)
            ->values()
            ->all();

        // 9. Medical Groups Breakdown
        $groupsBreakdown = Group::withCount('facilities')
            ->with(['facilities:id,group_id'])
            ->get()
            ->map(function (Group $group) use ($facilityStats, $totalAppointments, $facilities) {
                $groupFacilityIds = $group->facilities->pluck('id')->all();
                $appts = 0;
                $completed = 0;
                foreach ($groupFacilityIds as $fid) {
                    $st = $facilityStats->get($fid);
                    $appts += (int) ($st->total_count ?? 0);
                    $completed += (int) ($st->completed_count ?? 0);
                }
                $docsCount = $facilities->whereIn('id', $groupFacilityIds)->sum('doctor_profiles_count');

                return [
                    'id' => $group->id,
                    'name' => $group->name_ar,
                    'facilities_count' => (int) $group->facilities_count,
                    'doctors_count' => (int) $docsCount,
                    'appointments_count' => $appts,
                    'completed_count' => $completed,
                    'share_percentage' => $totalAppointments > 0 ? round(($appts / $totalAppointments) * 100, 1) : 0.0,
                ];
            })
            ->sortByDesc(fn ($row) => [$row['appointments_count'], $row['facilities_count']])
            ->take(8)
            ->values()
            ->all();

        return [
            'range' => $range,
            'role_view' => 'super_admin',
            'summary' => [
                'total_appointments' => $totalAppointments,
                'completed_count' => $completedCount,
                'no_show_count' => $noShowCount,
                'cancelled_count' => $cancelledCount,
                'active_upcoming_count' => $activeUpcomingCount,
                'waiting_now_count' => (int) ($liveNow->waiting_now ?? 0),
                'in_consultation_now_count' => (int) ($liveNow->in_consultation_now ?? 0),
                'today_total' => (int) ($liveNow->today_total ?? 0),
                'completion_rate' => $completionRate,
                'no_show_rate' => $noShowRate,
                'completed_revenue' => round((float) ($apptAgg->completed_revenue ?? 0), 2),
                'paid_revenue' => round((float) ($apptAgg->paid_revenue ?? 0), 2),
                'prescriptions_count' => $prescriptionsCount,
                'total_patients' => $totalPatients,
                'total_groups' => $totalGroups,
                'total_facilities' => $totalFacilities,
                'active_facilities' => $activeFacilities,
                'verified_facilities' => $verifiedFacilities,
                'hospitals_count' => $hospitalsCount,
                'clinics_count' => $clinicsCount,
                'total_doctors' => $totalDoctors,
                'approved_doctors' => $approvedDoctors,
                'pending_doctors' => $pendingDoctors,
                'available_doctors_now' => $availableDoctorsNow,
                'total_specialties' => $totalSpecialties,
                'total_staff' => (int) ($staffAgg->total_assignments ?? 0),
                'total_receptionists' => (int) ($staffAgg->receptionists_count ?? 0),
                'total_managers' => (int) ($staffAgg->managers_count ?? 0),
                'compliance_rate' => $complianceRateText,
                'avg_waiting_time' => $avgWaitingTimeText,
            ],
            'api_summary' => $apiData['summary'],
            'api_integrations' => $apiData['integrations'],
            'daily_trend' => $dailyTrend,
            'status_breakdown' => $statusBreakdown,
            'facilities_breakdown' => $facilitiesBreakdown,
            'specialties_breakdown' => $specialtiesBreakdown,
            'groups_breakdown' => $groupsBreakdown,
            'generated_at' => now()->format('Y-m-d H:i'),
        ];
    }

    /**
     * Compute real Connect API adoption, requests, latency, and bookings.
     */
    private function buildApiAnalytics($facilities, ?Carbon $startDate): array
    {
        $credentials = ConnectCredential::with('owner')->orderByDesc('last_used_at')->get();

        $totalCredentials = $credentials->count();
        $activeCredentialsList = $credentials->filter(fn (ConnectCredential $c) => $c->isActive());
        $activeCredentials = $activeCredentialsList->count();
        $liveCredentials = $activeCredentialsList->where('environment', 'live')->count();
        $sandboxCredentials = $activeCredentialsList->where('environment', 'sandbox')->count();
        $revokedCredentials = $credentials->where('status', 'revoked')->count();

        // Resolve distinct facilities that have active API access
        $allFacilityIds = $facilities->pluck('id')->all();
        $facilitiesByGroup = $facilities->groupBy('group_id')->map(fn ($list) => $list->pluck('id')->all());
        $connectedFacilityIds = [];

        foreach ($activeCredentialsList as $cred) {
            $scopes = is_array($cred->scopes) ? $cred->scopes : [];

            // Explicitly scoped numeric facility IDs
            foreach (array_keys($scopes) as $scopeFacilityId) {
                if (is_numeric($scopeFacilityId) && in_array((int) $scopeFacilityId, $allFacilityIds, true)) {
                    $connectedFacilityIds[(int) $scopeFacilityId] = true;
                }
            }

            // Ownership-based attribution (never let a Group/Test wildcard key falsely mark unrelated hospitals)
            if ($cred->owner_type === Facility::class && $cred->owner_id && in_array((int) $cred->owner_id, $allFacilityIds, true)) {
                $connectedFacilityIds[(int) $cred->owner_id] = true;
            } elseif ($cred->owner_type === Group::class && $cred->owner_id) {
                foreach ($facilitiesByGroup->get($cred->owner_id, []) as $fid) {
                    $connectedFacilityIds[$fid] = true;
                }
            }
        }

        $connectedIds = array_keys($connectedFacilityIds);
        $facilitiesWithApiCount = count($connectedIds);
        $totalFacilities = count($allFacilityIds);
        $apiAdoptionRate = $totalFacilities > 0
            ? round(($facilitiesWithApiCount / $totalFacilities) * 100, 1)
            : 0.0;

        // Requests volume per credential (from connect_usage_daily)
        $usageQuery = ConnectUsageDaily::query();
        if ($startDate) {
            $usageQuery->whereDate('usage_date', '>=', $startDate->toDateString());
        }
        $usageByCred = $usageQuery
            ->selectRaw('credential_id, SUM(request_count) as total_req')
            ->groupBy('credential_id')
            ->pluck('total_req', 'credential_id');

        $totalRequestsFromDaily = (int) $usageByCred->sum();

        // API Logs metrics (success rate, latency, fallback requests)
        $logsQuery = ConnectApiLog::query();
        if ($startDate) {
            $logsQuery->whereDate('created_at', '>=', $startDate->toDateString());
        }
        $logsAgg = (clone $logsQuery)->selectRaw("
            COUNT(*) as logs_count,
            SUM(CASE WHEN status_code >= 200 AND status_code < 400 THEN 1 ELSE 0 END) as success_count,
            AVG(duration_ms) as avg_latency_ms
        ")->first();

        $logsCount = (int) ($logsAgg->logs_count ?? 0);
        $logsByCred = (clone $logsQuery)
            ->selectRaw('credential_id, COUNT(*) as req_count')
            ->groupBy('credential_id')
            ->pluck('req_count', 'credential_id');

        $totalApiRequests = max($totalRequestsFromDaily, $logsCount);
        $apiSuccessRate = $logsCount > 0
            ? round(((int) ($logsAgg->success_count ?? 0) / $logsCount) * 100, 1)
            : ($totalApiRequests > 0 ? 100.0 : 0.0);
        $avgLatencyMs = $logsCount > 0 ? (int) round((float) ($logsAgg->avg_latency_ms ?? 0)) : 0;

        // Bookings created through Connect API
        $apiBookingsQuery = ConnectAppointmentLink::query();
        if ($startDate) {
            $apiBookingsQuery->whereDate('created_at', '>=', $startDate->toDateString());
        }
        $apiBookingsCount = (int) $apiBookingsQuery->count();

        $integrations = $credentials->take(8)->map(function (ConnectCredential $cred) use ($usageByCred, $logsByCred) {
            $ownerName = 'منصة نَسَق خفَّاق';
            if ($cred->owner instanceof Facility) {
                $ownerName = $cred->owner->name;
            } elseif ($cred->owner instanceof Group) {
                $ownerName = $cred->owner->name_ar;
            }

            $requests = max(
                (int) ($usageByCred[$cred->id] ?? 0),
                (int) ($logsByCred[$cred->id] ?? 0)
            );

            return [
                'id' => $cred->id,
                'integration_name' => $cred->integration_name,
                'owner_name' => $ownerName,
                'environment' => $cred->environment,
                'status' => $cred->isActive() ? 'active' : ($cred->status ?: 'inactive'),
                'requests_count' => $requests,
                'last_used_at' => $cred->last_used_at?->diffForHumans(),
            ];
        })->values()->all();

        return [
            'connected_facility_ids' => $connectedIds,
            'summary' => [
                'total_credentials' => $totalCredentials,
                'active_credentials' => $activeCredentials,
                'live_credentials' => $liveCredentials,
                'sandbox_credentials' => $sandboxCredentials,
                'revoked_credentials' => $revokedCredentials,
                'facilities_with_api_count' => $facilitiesWithApiCount,
                'total_facilities_count' => $totalFacilities,
                'api_adoption_rate' => $apiAdoptionRate,
                'total_api_requests' => $totalApiRequests,
                'api_success_rate' => $apiSuccessRate,
                'avg_latency_ms' => $avgLatencyMs,
                'api_booked_appointments_count' => $apiBookingsCount,
            ],
            'integrations' => $integrations,
        ];
    }

    /**
     * Build chronological daily trend points (compatible with DailyTrendChart).
     */
    private function buildDailyTrend($baseQuery, string $range, ?Carbon $startDate): array
    {
        $rows = (clone $baseQuery)
            ->selectRaw("
                DATE(appointment_date) as day_date,
                COUNT(*) as total_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_show_count,
                SUM(CASE WHEN status IN ('booked', 'confirmed', 'waiting', 'in_consultation') THEN 1 ELSE 0 END) as active_count
            ")
            ->groupBy(DB::raw('DATE(appointment_date)'))
            ->orderBy('day_date')
            ->get()
            ->keyBy(fn ($r) => Carbon::parse($r->day_date)->format('Y-m-d'));

        $points = [];

        if ($startDate !== null) {
            $daysCount = match ($range) {
                '7d' => 7,
                '14d' => 14,
                default => 30,
            };

            for ($i = 0; $i < $daysCount; $i++) {
                $d = $startDate->copy()->addDays($i);
                $iso = $d->format('Y-m-d');
                $row = $rows->get($iso);

                $points[] = [
                    'date' => $iso,
                    'label' => $d->format('m/d'),
                    'day_name' => self::ARABIC_DAYS[$d->dayOfWeek] ?? '',
                    'total' => (int) ($row->total_count ?? 0),
                    'completed' => (int) ($row->completed_count ?? 0),
                    'no_show' => (int) ($row->no_show_count ?? 0),
                    'active' => (int) ($row->active_count ?? 0),
                ];
            }

            return $points;
        }

        // All-time: latest 14 distinct active dates so the chart stays crisp and meaningful
        $sortedDates = $rows->keys()->sort()->values();
        if ($sortedDates->count() > 14) {
            $sortedDates = $sortedDates->slice(-14)->values();
        }

        foreach ($sortedDates as $iso) {
            $d = Carbon::parse($iso);
            $row = $rows->get($iso);

            $points[] = [
                'date' => $iso,
                'label' => $d->format('m/d'),
                'day_name' => self::ARABIC_DAYS[$d->dayOfWeek] ?? '',
                'total' => (int) ($row->total_count ?? 0),
                'completed' => (int) ($row->completed_count ?? 0),
                'no_show' => (int) ($row->no_show_count ?? 0),
                'active' => (int) ($row->active_count ?? 0),
            ];
        }

        return $points;
    }

    private function buildStatusBreakdown(
        int $total,
        int $completed,
        int $waitingAndConsult,
        int $confirmedUpcoming,
        int $noShow,
        int $cancelled
    ): array {
        $pct = fn (int $count): float => $total > 0 ? round(($count / $total) * 100, 1) : 0.0;

        return [
            [
                'key' => 'completed',
                'label' => 'كشوفات مكتملة',
                'count' => $completed,
                'percentage' => $pct($completed),
                'color' => '#059669',
            ],
            [
                'key' => 'waiting_consult',
                'label' => 'بالانتظار وقيد الكشف',
                'count' => $waitingAndConsult,
                'percentage' => $pct($waitingAndConsult),
                'color' => '#005ab5',
            ],
            [
                'key' => 'confirmed',
                'label' => 'حجوزات مؤكدة قادمة',
                'count' => $confirmedUpcoming,
                'percentage' => $pct($confirmedUpcoming),
                'color' => '#6366f1',
            ],
            [
                'key' => 'no_show',
                'label' => 'لم يحضر (غائب)',
                'count' => $noShow,
                'percentage' => $pct($noShow),
                'color' => '#f59e0b',
            ],
            [
                'key' => 'cancelled',
                'label' => 'ملغية',
                'count' => $cancelled,
                'percentage' => $pct($cancelled),
                'color' => '#ef4444',
            ],
        ];
    }
}

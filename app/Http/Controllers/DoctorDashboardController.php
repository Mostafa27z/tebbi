<?php

namespace App\Http\Controllers;

use App\Http\Requests\Doctor\StoreScheduleShiftRequest;
use App\Models\Appointment;
use App\Models\DoctorProfile;
use App\Models\DoctorSchedule;
use App\Models\DoctorService;
use App\Models\Prescription;
use App\Models\QueueTicket;
use App\Services\DoctorScheduleService;
use App\Services\OverviewAnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DoctorDashboardController extends Controller
{
    public static function pushFacilityLiveEvent(int $facilityId, array $eventData): void
    {
        if ($facilityId <= 0) {
            return;
        }

        $cacheKey = "facility_live_events_{$facilityId}";
        $events = Cache::get($cacheKey, []);
        if (! is_array($events)) {
            $events = [];
        }

        // Keep only events from the last 15 minutes
        $cutoff = Carbon::now()->subMinutes(15)->getTimestampMs();
        $events = array_values(array_filter($events, fn ($e) => ($e['timestamp_ms'] ?? 0) >= $cutoff));

        array_unshift($events, array_merge([
            'id' => uniqid('evt_', true),
            'created_at' => Carbon::now()->toIso8601String(),
            'timestamp_ms' => Carbon::now()->getTimestampMs(),
        ], $eventData));

        // Keep max 15 recent events
        $events = array_slice($events, 0, 15);
        Cache::put($cacheKey, $events, now()->addMinutes(30));
    }

    private function getDoctorData(Request $request, bool $includeHistory = false): array
    {
        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $doctor->loadMissing(['user', 'specialty', 'clinic', 'doctorFacilities.facility', 'services']);

        Appointment::syncPastAppointments();
        $today = Carbon::today();

        $todayAppointments = Appointment::with(['patient', 'queueTicket', 'prescription', 'facility', 'doctorService'])
            ->where('doctor_id', $doctor->id)
            ->where(function ($q) use ($today) {
                // 1. Any patient currently checked in / waiting in lobby or in consultation (regardless of scheduled date)
                $q->whereIn('status', ['waiting', 'in_consultation'])
                // 2. All active/confirmed/booked appointments from today onwards
                  ->orWhere(function ($activeQ) use ($today) {
                      $activeQ->whereDate('appointment_date', '>=', $today)
                              ->whereIn('status', ['booked', 'confirmed']);
                  })
                // 3. All appointments of today (including completed/cancelled today)
                  ->orWhere(function ($todayQ) use ($today) {
                      $todayQ->whereDate('appointment_date', $today);
                  });
            })
            ->orderByRaw("CASE 
                WHEN status = 'in_consultation' THEN 1 
                WHEN status = 'waiting' THEN 2 
                WHEN status IN ('confirmed', 'booked') THEN 3 
                ELSE 4 
            END")
            ->orderBy('appointment_date')
            ->orderBy('appointment_time')
            ->get();

        // Past consultations & history (last 100) loaded on history view only
        $historyAppointments = $includeHistory
            ? Appointment::with(['patient', 'queueTicket', 'prescription', 'facility', 'doctorService'])
                ->where('doctor_id', $doctor->id)
                ->whereIn('status', ['completed', 'no_show', 'cancelled'])
                ->orderByDesc('appointment_date')
                ->orderByDesc('appointment_time')
                ->take(100)
                ->get()
            : collect();

        // Current patient in examination
        $currentSession = $todayAppointments->firstWhere('status', 'in_consultation')
                       ?? $todayAppointments->firstWhere('status', 'waiting');

        // Stats for doctor
        $totalToday = $todayAppointments->count();
        $waitingInLobby = $todayAppointments->where('status', 'waiting')->count();
        $inConsultationCount = $todayAppointments->where('status', 'in_consultation')->count();
        $completedToday = $todayAppointments->where('status', 'completed')->count();
        $notArrivedToday = $todayAppointments->whereIn('status', ['confirmed', 'booked'])->count();
        $insuranceCount = $todayAppointments->where('payment_method', 'insurance')->count();

        return [
            'doctor' => $doctor,
            'services' => $doctor->services,
            'todayAppointments' => $todayAppointments,
            'historyAppointments' => $historyAppointments,
            'currentSession' => $currentSession,
            'stats' => [
                'totalPatients' => $totalToday,
                'waitingCount' => $waitingInLobby,
                'inConsultationCount' => $inConsultationCount,
                'completedCount' => $completedToday,
                'notArrivedCount' => $notArrivedToday,
                'insuranceCount' => $insuranceCount,
                'currentTicketNum' => $currentSession ? ($currentSession->queueTicket?->ticket_number ?? null) : null,
                'servicesCount' => $doctor->services->where('is_active', true)->count(),
            ]
        ];
    }

    public function overview(Request $request, OverviewAnalyticsService $analytics): Response
    {
        $user = $request->user();
        $doctor = $user?->doctorProfile;

        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $doctor->loadMissing(['user', 'specialty', 'clinic']);
        Appointment::syncPastAppointments();

        $range = $analytics->normalizeRange($request->query('range', 'all'));
        $overview = $analytics->buildDoctorOverview($doctor, $range);

        return Inertia::render('doctor/overview', [
            'doctor' => $doctor,
            'overview' => $overview,
        ]);
    }

    public function overviewData(Request $request, OverviewAnalyticsService $analytics): \Illuminate\Http\JsonResponse
    {
        $user = $request->user();
        $doctor = $user?->doctorProfile;

        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $range = $analytics->normalizeRange($request->query('range', 'all'));
        $overview = $analytics->buildDoctorOverview($doctor, $range);

        return response()->json($overview);
    }

    public function index(Request $request): Response
    {
        $data = $this->getDoctorData($request);
        return Inertia::render('doctor/dashboard', $data);
    }

    public function services(Request $request): Response
    {
        $data = $this->getDoctorData($request);
        return Inertia::render('doctor/services', $data);
    }

    public function storeService(Request $request)
    {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:160',
            'description' => 'nullable|string|max:500',
            'price' => 'required|numeric|min:0|max:100000',
            'duration_minutes' => 'required|integer|min:5|max:720',
            'is_active' => 'sometimes|boolean',
        ]);

        DoctorService::create([
            'doctor_profile_id' => $doctor->id,
            'name' => trim($validated['name']),
            'description' => isset($validated['description']) ? trim((string) $validated['description']) ?: null : null,
            'price' => $validated['price'],
            'duration_minutes' => $validated['duration_minutes'],
            'is_active' => $validated['is_active'] ?? true,
            'sort_order' => ($doctor->services()->max('sort_order') ?? 0) + 1,
        ]);

        return back()->with('success', 'تم إضافة نوع الكشف بنجاح وسيظهر للمرضى في صفحة الحجز.');
    }

    public function updateService(Request $request, DoctorService $doctorService)
    {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor || (int) $doctorService->doctor_profile_id !== (int) $doctor->id) {
            abort(403, 'غير مصرح لك بتعديل خدمات طبيب آخر.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:160',
            'description' => 'nullable|string|max:500',
            'price' => 'required|numeric|min:0|max:100000',
            'duration_minutes' => 'required|integer|min:5|max:720',
            'is_active' => 'sometimes|boolean',
        ]);

        $doctorService->update([
            'name' => trim($validated['name']),
            'description' => isset($validated['description']) ? trim((string) $validated['description']) ?: null : null,
            'price' => $validated['price'],
            'duration_minutes' => $validated['duration_minutes'],
            'is_active' => $validated['is_active'] ?? $doctorService->is_active,
        ]);

        return back()->with('success', 'تم تحديث بيانات نوع الكشف بنجاح.');
    }

    public function toggleService(Request $request, DoctorService $doctorService)
    {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor || (int) $doctorService->doctor_profile_id !== (int) $doctor->id) {
            abort(403, 'غير مصرح لك بتعديل خدمات طبيب آخر.');
        }

        $doctorService->update([
            'is_active' => ! $doctorService->is_active,
        ]);

        $msg = $doctorService->is_active
            ? 'تم تفعيل نوع الكشف وإظهاره للمرضى عند الحجز.'
            : 'تم إخفاء نوع الكشف مؤقتاً من قائمة الحجز.';

        return back()->with('success', $msg);
    }

    public function destroyService(Request $request, DoctorService $doctorService)
    {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor || (int) $doctorService->doctor_profile_id !== (int) $doctor->id) {
            abort(403, 'غير مصرح لك بحذف خدمات طبيب آخر.');
        }

        $doctorService->delete();

        return back()->with('success', 'تم حذف نوع الكشف بنجاح.');
    }

    public function updateSlotCapacity(Request $request)
    {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $validated = $request->validate([
            'slot_auto_confirm_limit' => 'required|integer|min:0|max:20',
            'slot_waitlist_limit' => 'required|integer|min:0|max:20',
        ]);

        if (((int) $validated['slot_auto_confirm_limit'] + (int) $validated['slot_waitlist_limit']) < 1) {
            throw ValidationException::withMessages([
                'slot_auto_confirm_limit' => 'يجب أن يكون إجمالي السعة (التأكيد الفوري + الانتظار) مريضاً واحداً على الأقل.',
            ]);
        }

        $doctor->update([
            'slot_auto_confirm_limit' => (int) $validated['slot_auto_confirm_limit'],
            'slot_waitlist_limit' => (int) $validated['slot_waitlist_limit'],
        ]);

        return back()->with('success', 'تم حفظ إعدادات سعة المواعيد والتأكيد التلقائي بنجاح.');
    }

    public function history(Request $request): Response
    {
        $data = $this->getDoctorData($request, true);
        return Inertia::render('doctor/history', $data);
    }

    public function schedule(Request $request, DoctorScheduleService $scheduleService): Response
    {
        $data = $this->getDoctorData($request);
        $data['schedules'] = $scheduleService->getDoctorSchedules($data['doctor']);

        return Inertia::render('doctor/schedule', $data);
    }

    public function storeScheduleShift(StoreScheduleShiftRequest $request, DoctorScheduleService $scheduleService)
    {
        $doctor = $request->user()->doctorProfile;
        $scheduleService->createShift($doctor, $request->validated());

        return back()->with('success', 'تمت إضافة فترة العمل بنجاح وتحديث المواعيد المتاحة للمرضى.');
    }

    public function updateScheduleShift(
        StoreScheduleShiftRequest $request,
        DoctorSchedule $schedule,
        DoctorScheduleService $scheduleService
    ) {
        $doctor = $request->user()->doctorProfile;
        $scheduleService->updateShift($doctor, $schedule, $request->validated());

        return back()->with('success', 'تم تحديث فترة العمل والمواعيد المتاحة بنجاح.');
    }

    public function toggleScheduleShift(
        Request $request,
        DoctorSchedule $schedule,
        DoctorScheduleService $scheduleService
    ) {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $updated = $scheduleService->toggleShift($doctor, $schedule);
        $msg = $updated->is_active
            ? 'تم تفعيل فترة العمل وإظهار مواعيدها للمرضى.'
            : 'تم إيقاف فترة العمل مؤقتاً وإخفاء مواعيدها من الحجز.';

        return back()->with('success', $msg);
    }

    public function destroyScheduleShift(
        Request $request,
        DoctorSchedule $schedule,
        DoctorScheduleService $scheduleService
    ) {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $scheduleService->deleteShift($doctor, $schedule);

        return back()->with('success', 'تم حذف فترة العمل من الجدول الأسبوعي بنجاح.');
    }

    public function copyScheduleDay(Request $request, DoctorScheduleService $scheduleService)
    {
        $doctor = $request->user()?->doctorProfile;
        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $validated = $request->validate([
            'source_day' => ['required', 'integer', 'between:0,6'],
            'target_days' => ['required', 'array', 'min:1'],
            'target_days.*' => ['integer', 'between:0,6'],
        ], [
            'target_days.required' => 'يرجى اختيار يوم واحد على الأقل لنسخ الجدول إليه.',
            'target_days.min' => 'يرجى اختيار يوم واحد على الأقل لنسخ الجدول إليه.',
        ]);

        $scheduleService->copyDayToDays($doctor, (int) $validated['source_day'], $validated['target_days']);

        return back()->with('success', 'تم نسخ فترات العمل بنجاح إلى الأيام المحددة.');
    }

    public function callNext(Request $request)
    {
        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        if (! $doctor) {
            abort(403, 'غير مصرح لك باستدعاء الحالات لعدم وجود ملف طبيب مرتبط.');
        }

        $doctor->loadMissing(['user', 'specialty']);
        $doctorId = $doctor->id;
        $today = Carbon::today();

        $gupshup = app(\App\Services\GupshupWhatsAppService::class);

        // 1. Complete any currently active consultation for this doctor
        $activeAppts = Appointment::with('queueTicket')
            ->where('doctor_id', $doctorId)
            ->where('status', 'in_consultation')
            ->get();

        foreach ($activeAppts as $activeAppt) {
            $activeAppt->confirmFinishConsultation($user->id);
            $gupshup->notifyConsultationCompleted($activeAppt);
        }

        QueueTicket::whereHas('appointment', function ($q) use ($doctorId) {
            $q->where('doctor_id', $doctorId);
        })->whereIn('status', ['examining', 'called'])->update([
            'status' => 'completed',
            'completed_at' => Carbon::now(),
        ]);

        // 2. Find next waiting appointment (priority: 'waiting', then upcoming 'confirmed'/'booked')
        $nextAppt = Appointment::with(['patient', 'queueTicket'])
            ->where('doctor_id', $doctorId)
            ->where('status', 'waiting')
            ->orderBy('appointment_date')
            ->orderBy('appointment_time')
            ->first();

        if (! $nextAppt) {
            $nextAppt = Appointment::with(['patient', 'queueTicket'])
                ->where('doctor_id', $doctorId)
                ->whereDate('appointment_date', '>=', $today)
                ->whereIn('status', ['confirmed', 'booked'])
                ->orderBy('appointment_date')
                ->orderBy('appointment_time')
                ->first();
        }

        if (! $nextAppt) {
            return back()->with('info', 'لا يوجد مرضى في قائمة الانتظار حالياً.');
        }

        // Ensure ticket exists
        $ticket = $nextAppt->queueTicket;
        if (! $ticket) {
            $maxNum = QueueTicket::whereHas('appointment', function ($q) use ($doctorId) {
                $q->where('doctor_id', $doctorId);
            })->max('ticket_number') ?? 0;

            $ticket = QueueTicket::create([
                'appointment_id' => $nextAppt->id,
                'ticket_number' => $maxNum + 1,
                'current_serving_number' => $maxNum + 1,
                'status' => 'called',
                'queue_date' => $today,
                'estimated_wait_minutes' => 0,
                'called_at' => Carbon::now(),
                'last_called_at' => Carbon::now(),
                'call_count' => 1,
                'started_at' => Carbon::now(),
            ]);
        } else {
            $ticket->update([
                'status' => 'called',
                'current_serving_number' => $ticket->ticket_number,
                'estimated_wait_minutes' => 0,
                'called_at' => Carbon::now(),
                'last_called_at' => Carbon::now(),
                'call_count' => ($ticket->call_count ?? 0) + 1,
                'started_at' => Carbon::now(),
            ]);
        }

        $nextAppt->update([
            'status' => 'in_consultation',
            'booking_confirmed_at' => $nextAppt->booking_confirmed_at ?? Carbon::now(),
            'booking_confirmed_by' => $nextAppt->booking_confirmed_by ?? $user->id,
            'arrival_confirmed_at' => $nextAppt->arrival_confirmed_at ?? Carbon::now(),
            'arrival_confirmed_by' => $nextAppt->arrival_confirmed_by ?? $user->id,
        ]);

        // Update current_serving_number on all remaining tickets for this doctor
        $slotMinutes = $doctor->waiting_time_minutes ?: 15;
        $remainingTickets = QueueTicket::with('appointment.patient')
            ->whereHas('appointment', function ($q) use ($doctorId) {
                $q->where('doctor_id', $doctorId);
            })->where('status', 'waiting')->get();

        foreach ($remainingTickets as $remTicket) {
            $ahead = max(0, $remTicket->ticket_number - $ticket->ticket_number);
            $remTicket->update([
                'current_serving_number' => $ticket->ticket_number,
                'estimated_wait_minutes' => ($ahead * $slotMinutes) + (int) ($remTicket->delay_minutes ?? 0),
            ]);

            // Template 4: Notify the next patient in line that only 1 patient is ahead of them
            if ($ahead === 1 && $remTicket->appointment) {
                $gupshup->notifyTurnApproaching($remTicket->appointment);
            }
        }

        // Template 5: Notify the called patient to enter the consultation room now
        $gupshup->notifyPatientCalled($nextAppt);

        $facilityId = (int) ($nextAppt->facility_id ?: $doctor->clinic_id ?: 0);
        $doctorName = $doctor->user?->name ?? 'الطبيب';
        $patientName = $nextAppt->patient?->name ?? "تذكرة #{$ticket->ticket_number}";

        self::pushFacilityLiveEvent($facilityId, [
            'id' => 'call_' . $nextAppt->id . '_' . Carbon::now()->getTimestampMs(),
            'type' => 'call_next',
            'doctor_id' => $doctorId,
            'doctor_name' => $doctorName,
            'specialty_name' => $doctor->specialty?->name_ar ?? 'العيادة',
            'patient_name' => $patientName,
            'ticket_number' => $ticket->ticket_number,
            'booking_reference' => $nextAppt->booking_reference,
            'appointment_id' => $nextAppt->id,
            'message' => "استدعى {$doctorName} المريض التالي ({$patientName}) - تذكرة رقم #{$ticket->ticket_number} للدخول إلى غرفة الفحص الآن.",
        ]);

        return back()->with('success', "تم استدعاء المريض ({$patientName} - تذكرة #{$ticket->ticket_number}) وإرسال تنبيه فوري لشاشة الاستقبال وشاشة المريض.");
    }

    public function addDelay(Request $request, Appointment $appointment)
    {
        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        if (! $user || ($user->role !== 'admin' && (! $doctor || $appointment->doctor_id !== $doctor->id))) {
            abort(403, 'غير مصرح لك بتعديل مواعيد هذا الطبيب.');
        }

        $validated = $request->validate([
            'delay_minutes' => 'required|integer|min:5|max:180',
            'delay_reason' => 'nullable|string|max:255',
        ]);

        $addedMinutes = (int) $validated['delay_minutes'];
        $reason = $validated['delay_reason'] ?: 'نعتذر عن التأخير: تستدعي الحالة السريرية الحالية وقتاً إضافياً لتقديم العناية الطبية اللازمة. تم ترحيل وقت موعدك تلقائياً.';

        // 1. Update current appointment
        $appointment->increment('delay_minutes', $addedMinutes);
        $appointment->update(['delay_reason' => $reason]);
        if ($appointment->queueTicket) {
            $appointment->queueTicket->increment('delay_minutes', $addedMinutes);
        }

        // 2. Shift all waiting/confirmed/booked appointments for this doctor on the same date
        $subsequentAppts = Appointment::with(['queueTicket', 'patient', 'doctor.user', 'facility'])
            ->where('doctor_id', $appointment->doctor_id)
            ->whereDate('appointment_date', $appointment->appointment_date)
            ->where('id', '!=', $appointment->id)
            ->whereIn('status', ['waiting', 'confirmed', 'booked'])
            ->get();

        $gupshup = app(\App\Services\GupshupWhatsAppService::class);

        foreach ($subsequentAppts as $subAppt) {
            $subAppt->increment('delay_minutes', $addedMinutes);
            $subAppt->update(['delay_reason' => $reason]);

            if ($subAppt->queueTicket) {
                $subAppt->queueTicket->increment('estimated_wait_minutes', $addedMinutes);
                $subAppt->queueTicket->increment('delay_minutes', $addedMinutes);
            }

            // Template 8: Notify patient of doctor delay and newly expected appointment time
            $gupshup->notifyAppointmentDelayed($subAppt, $addedMinutes);
        }

        // If the current appointment itself is still waiting/confirmed/booked (prior to consultation), notify them as well
        if (in_array($appointment->status, ['waiting', 'confirmed', 'booked'], true)) {
            $gupshup->notifyAppointmentDelayed($appointment, $addedMinutes);
        }

        $appointment->loadMissing(['doctor.user', 'doctor.specialty', 'patient']);
        $docModel = $appointment->doctor;
        $facilityId = (int) ($appointment->facility_id ?: $docModel?->clinic_id ?: 0);
        $doctorName = $docModel?->user?->name ?? 'الطبيب';
        $patientName = $appointment->patient?->name ?? 'المريض الحالي';

        self::pushFacilityLiveEvent($facilityId, [
            'id' => 'delay_' . $appointment->id . '_' . $addedMinutes . '_' . Carbon::now()->getTimestampMs(),
            'type' => 'delay_added',
            'doctor_id' => $appointment->doctor_id,
            'doctor_name' => $doctorName,
            'specialty_name' => $docModel?->specialty?->name_ar ?? 'العيادة',
            'patient_name' => $patientName,
            'added_minutes' => $addedMinutes,
            'total_delay_minutes' => $appointment->delay_minutes,
            'delay_reason' => $reason,
            'affected_count' => $subsequentAppts->count(),
            'appointment_id' => $appointment->id,
            'message' => "قام {$doctorName} بتمديد الكشف الحالي بمقدار (+{$addedMinutes} دقيقة) وتم تحديث أوقات انتظار المرضى تلقائياً.",
        ]);

        return back()->with('success', "تم تمديد وقت الكشف (+{$addedMinutes} دقيقة) بنجاح، وتحديث مواعيد كافة المرضى وإرسال تنبيه فوري للاستقبال والمرضى.");
    }

    public function startConsultation(Request $request, Appointment $appointment)
    {
        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        if (! $user || ($user->role !== 'admin' && (! $doctor || $appointment->doctor_id !== $doctor->id))) {
            abort(403, 'غير مصرح لك ببدء كشف لطبيب آخر.');
        }

        $appointment->update([
            'status' => 'in_consultation',
            'booking_confirmed_at' => $appointment->booking_confirmed_at ?? Carbon::now(),
            'booking_confirmed_by' => $appointment->booking_confirmed_by ?? $user->id,
            'arrival_confirmed_at' => $appointment->arrival_confirmed_at ?? Carbon::now(),
            'arrival_confirmed_by' => $appointment->arrival_confirmed_by ?? $user->id,
        ]);

        $ticket = $appointment->queueTicket;
        if ($ticket) {
            $ticket->update([
                'status' => 'called',
                'current_serving_number' => $ticket->ticket_number,
                'called_at' => Carbon::now(),
                'last_called_at' => Carbon::now(),
                'call_count' => ($ticket->call_count ?? 0) + 1,
                'started_at' => Carbon::now(),
            ]);
        }

        $appointment->loadMissing(['doctor.user', 'doctor.specialty', 'patient']);
        $docModel = $appointment->doctor;
        $facilityId = (int) ($appointment->facility_id ?: $docModel?->clinic_id ?: 0);
        $doctorName = $docModel?->user?->name ?? 'الطبيب';
        $patientName = $appointment->patient?->name ?? 'المريض';
        $ticketNum = $ticket?->ticket_number ?? 1;

        self::pushFacilityLiveEvent($facilityId, [
            'id' => 'call_' . $appointment->id . '_' . Carbon::now()->getTimestampMs(),
            'type' => 'call_next',
            'doctor_id' => $appointment->doctor_id,
            'doctor_name' => $doctorName,
            'specialty_name' => $docModel?->specialty?->name_ar ?? 'العيادة',
            'patient_name' => $patientName,
            'ticket_number' => $ticketNum,
            'booking_reference' => $appointment->booking_reference,
            'appointment_id' => $appointment->id,
            'message' => "استدعى {$doctorName} المريض ({$patientName}) - تذكرة رقم #{$ticketNum} للدخول إلى غرفة الفحص الآن.",
        ]);

        // Send WhatsApp notification (Template 5: Patient Called)
        app(\App\Services\GupshupWhatsAppService::class)->notifyPatientCalled($appointment);

        return back()->with('success', 'تم بدء الكشف الطبي للمريض وإشعار الاستقبال وشاشة المريض.');
    }

    public function completeConsultation(Request $request, Appointment $appointment)
    {
        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        if (! $user || ($user->role !== 'admin' && (! $doctor || $appointment->doctor_id !== $doctor->id))) {
            abort(403, 'غير مصرح لك بإنهاء كشف لطبيب آخر.');
        }

        $appointment->confirmFinishConsultation($user->id);

        $prescription = null;
        if ($request->filled('diagnosis')) {
            $rawMeds = $request->input('medications', []);
            $sanitizedMeds = is_array($rawMeds)
                ? collect($rawMeds)
                    ->filter(fn ($m) => is_array($m) ? !empty(trim((string) ($m['name'] ?? ''))) : !empty(trim((string) $m)))
                    ->map(fn ($m) => is_array($m) ? [
                        'name' => trim((string) ($m['name'] ?? '')),
                        'dose' => trim((string) ($m['dose'] ?? $m['dosage'] ?? '')),
                        'frequency' => trim((string) ($m['frequency'] ?? '')),
                        'duration' => trim((string) ($m['duration'] ?? '')),
                        'instructions' => trim((string) ($m['instructions'] ?? $m['notes'] ?? '')),
                    ] : ['name' => trim((string) $m), 'dose' => '', 'frequency' => '', 'duration' => '', 'instructions' => ''])
                    ->values()
                    ->all()
                : [];

            $prescription = Prescription::updateOrCreate(
                ['appointment_id' => $appointment->id],
                [
                    'patient_id' => $appointment->patient_id,
                    'doctor_id' => $appointment->doctor_id,
                    'prescription_code' => 'RX-' . rand(100000, 999999),
                    'diagnosis' => $request->input('diagnosis'),
                    'doctor_notes' => $request->input('notes'),
                    'medications' => $sanitizedMeds,
                    'is_dispensed' => false,
                ]
            );
        }

        $appointment->loadMissing(['doctor.user', 'doctor.specialty', 'patient']);
        $docModel = $appointment->doctor;
        $facilityId = (int) ($appointment->facility_id ?: $docModel?->clinic_id ?: 0);
        $doctorName = $docModel?->user?->name ?? 'الطبيب';
        $patientName = $appointment->patient?->name ?? 'المريض';
        $ticketNum = $appointment->queueTicket?->ticket_number ?? 1;

        // Push live completion event to facility dashboard and waiting rooms
        self::pushFacilityLiveEvent($facilityId, [
            'id' => 'completed_' . $appointment->id . '_' . Carbon::now()->getTimestampMs(),
            'type' => 'consultation_completed',
            'doctor_id' => $appointment->doctor_id,
            'doctor_name' => $doctorName,
            'specialty_name' => $docModel?->specialty?->name_ar ?? 'العيادة',
            'patient_name' => $patientName,
            'ticket_number' => $ticketNum,
            'booking_reference' => $appointment->booking_reference,
            'appointment_id' => $appointment->id,
            'message' => "أنهى {$doctorName} الكشف الطبي للمريض ({$patientName}) - تذكرة رقم #{$ticketNum}.",
        ]);

        // Send WhatsApp notification (Template 6: Stage 3 Consultation Completed & Prescription)
        app(\App\Services\GupshupWhatsAppService::class)->notifyConsultationCompleted($appointment, $prescription);

        return back()->with('success', 'تم إنهاء الكشف الطبي واعتماده بنجاح (المرحلة 3: تأكيد إنهاء الكشف من الطبيب).');
    }

    public function toggleAvailability(Request $request)
    {
        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        if (! $doctor) {
            abort(403, 'لا يوجد ملف طبيب مرتبط بهذا الحساب.');
        }

        $doctor->update([
            'is_available_today' => ! $doctor->is_available_today,
        ]);

        $statusText = $doctor->is_available_today ? 'متاح لاستقبال المرضى' : 'غير متاح حالياً';
        return back()->with('success', 'تم تحديث حالة تواجد الطبيب إلى: ' . $statusText);
    }

    public function saveConsultation(Request $request, $appointmentId)
    {
        $validated = $request->validate([
            'diagnosis' => 'required|string',
            'notes' => 'nullable|string',
            'medications' => 'nullable|array',
        ]);

        $user = $request->user();
        $doctor = $user ? $user->doctorProfile : null;

        $appointment = Appointment::findOrFail($appointmentId);

        if (! $user || ($user->role !== 'admin' && (! $doctor || $appointment->doctor_id !== $doctor->id))) {
            abort(403, 'غير مصرح لك بتعديل أو إنهاء كشف يخص طبيباً آخر.');
        }
        
        $appointment->confirmFinishConsultation($user->id);

        $rawMeds = $request->input('medications', []);
        $sanitizedMeds = is_array($rawMeds)
            ? collect($rawMeds)
                ->filter(function ($m) {
                    if (is_array($m)) {
                        return !empty(trim((string) ($m['name'] ?? '')));
                    }
                    return !empty(trim((string) $m));
                })
                ->map(function ($m) {
                    if (is_array($m)) {
                        return [
                            'name' => trim((string) ($m['name'] ?? '')),
                            'dose' => trim((string) ($m['dose'] ?? $m['dosage'] ?? '')),
                            'frequency' => trim((string) ($m['frequency'] ?? '')),
                            'duration' => trim((string) ($m['duration'] ?? '')),
                            'instructions' => trim((string) ($m['instructions'] ?? $m['notes'] ?? '')),
                        ];
                    }
                    return [
                        'name' => trim((string) $m),
                        'dose' => '',
                        'frequency' => '',
                        'duration' => '',
                        'instructions' => '',
                    ];
                })
                ->values()
                ->all()
            : [];

        $prescription = Prescription::updateOrCreate(
            ['appointment_id' => $appointment->id],
            [
                'patient_id' => $appointment->patient_id,
                'doctor_id' => $appointment->doctor_id,
                'prescription_code' => 'RX-' . rand(100000, 999999),
                'diagnosis' => $validated['diagnosis'],
                'doctor_notes' => $validated['notes'] ?? null,
                'medications' => $sanitizedMeds,
                'is_dispensed' => false,
            ]
        );

        $appointment->loadMissing(['doctor.user', 'doctor.specialty', 'patient']);
        $docModel = $appointment->doctor;
        $facilityId = (int) ($appointment->facility_id ?: $docModel?->clinic_id ?: 0);
        $doctorName = $docModel?->user?->name ?? 'الطبيب';
        $patientName = $appointment->patient?->name ?? 'المريض';
        $ticketNum = $appointment->queueTicket?->ticket_number ?? 1;

        $hasMedications = count($sanitizedMeds) > 0;
        $eventMsg = $hasMedications
            ? "أنهى {$doctorName} الكشف الطبي للمريض ({$patientName}) - تذكرة رقم #{$ticketNum} وأصدر الوصفة الطبية."
            : "أنهى {$doctorName} الكشف الطبي للمريض ({$patientName}) - تذكرة رقم #{$ticketNum} (استشارة سريرية).";

        // Push live completion event to facility dashboard and waiting rooms
        self::pushFacilityLiveEvent($facilityId, [
            'id' => 'completed_' . $appointment->id . '_' . Carbon::now()->getTimestampMs(),
            'type' => 'consultation_completed',
            'doctor_id' => $appointment->doctor_id,
            'doctor_name' => $doctorName,
            'specialty_name' => $docModel?->specialty?->name_ar ?? 'العيادة',
            'patient_name' => $patientName,
            'ticket_number' => $ticketNum,
            'booking_reference' => $appointment->booking_reference,
            'appointment_id' => $appointment->id,
            'message' => $eventMsg,
        ]);

        // Send WhatsApp notification (Template 6: Stage 3 Consultation Completed & Prescription)
        app(\App\Services\GupshupWhatsAppService::class)->notifyConsultationCompleted($appointment, $prescription);

        return back()->with('success', 'تم إنهاء الكشف وإصدار الوصفة الطبية بنجاح.');
    }
}

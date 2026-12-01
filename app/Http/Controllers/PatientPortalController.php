<?php

namespace App\Http\Controllers;

use App\Http\Requests\Patient\StoreDoctorReviewRequest;
use App\Models\Appointment;
use App\Models\DoctorReview;
use App\Models\MedicalRecord;
use App\Models\Prescription;
use App\Models\User;
use App\Services\DoctorReviewService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PatientPortalController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(401);
        }

        $today = Carbon::today()->toDateString();

        // 1. Automatically mark past unattended appointments as 'no_show'
        Appointment::syncPastAppointments();

        // 2. Fetch Today's Appointment (Strictly for today's date)
        $todayApptModel = Appointment::with([
            'doctor.user',
            'doctor.specialty',
            'doctor.clinic',
            'facility',
            'queueTicket',
            'prescription',
            'review',
        ])
        ->where('patient_id', $user->id)
        ->whereDate('appointment_date', $today)
        ->whereIn('status', ['booked', 'waiting', 'confirmed', 'in_consultation', 'completed'])
        ->orderByDesc('id')
        ->first();

        $todayAppointment = null;
        if ($todayApptModel) {
            $facility = $todayApptModel->facility ?? $todayApptModel->doctor?->clinic;

            $peopleAhead = 0;
            if ($todayApptModel->status === 'waiting') {
                $peopleAhead = Appointment::where('doctor_id', $todayApptModel->doctor_id)
                    ->whereDate('appointment_date', $today)
                    ->where('status', 'waiting')
                    ->where('id', '<', $todayApptModel->id)
                    ->count();
            }

            $todayAppointment = array_merge($todayApptModel->toArray(), [
                'clinic_location' => $facility ? [
                    'id' => $facility->id,
                    'name' => $facility->name,
                    'branch_name' => $facility->branch_name,
                    'address' => $facility->address,
                    'city' => $facility->city,
                    'district' => $facility->district,
                    'phone' => $facility->phone,
                    'latitude' => $facility->latitude ?? 24.6978,
                    'longitude' => $facility->longitude ?? 46.6841,
                    'checkin_code' => 'NASAQ-FAC-' . $facility->id,
                ] : null,
                'people_ahead' => $peopleAhead,
                'is_today' => true,
            ]);
        }

        // 3. Upcoming Future Appointments (strictly appointment_date > today)
        $rawUpcoming = Appointment::with([
            'doctor.user',
            'doctor.specialty',
            'doctor.clinic',
            'facility',
            'queueTicket',
        ])
        ->where('patient_id', $user->id)
        ->whereDate('appointment_date', '>', $today)
        ->whereIn('status', ['booked', 'confirmed'])
        ->orderBy('appointment_date')
        ->orderBy('appointment_time')
        ->get();

        $upcomingAppointments = $rawUpcoming->map(function ($appt) {
            $facility = $appt->facility ?? $appt->doctor?->clinic;
            return array_merge($appt->toArray(), [
                'clinic_location' => $facility ? [
                    'id' => $facility->id,
                    'name' => $facility->name,
                    'branch_name' => $facility->branch_name,
                    'address' => $facility->address,
                    'city' => $facility->city,
                    'district' => $facility->district,
                    'phone' => $facility->phone,
                    'latitude' => $facility->latitude ?? 24.6978,
                    'longitude' => $facility->longitude ?? 46.6841,
                    'checkin_code' => 'NASAQ-FAC-' . $facility->id,
                ] : null,
                'people_ahead' => 0,
                'is_today' => false,
            ]);
        });

        // 4. Past Appointments (completed, missed/no_show, cancelled, or passed date)
        $pastAppointments = Appointment::with([
            'doctor.user',
            'doctor.specialty',
            'doctor.clinic',
            'facility',
            'prescription',
            'review',
        ])
        ->where('patient_id', $user->id)
        ->where(function ($q) use ($today) {
            $q->whereIn('status', ['completed', 'cancelled', 'no_show'])
              ->orWhereDate('appointment_date', '<', $today);
        })
        ->orderByDesc('appointment_date')
        ->orderByDesc('appointment_time')
        ->get();

        $completedAppointments = $pastAppointments->filter(fn ($a) => $a->status === 'completed')->values();
        $missedAppointments = $pastAppointments->filter(fn ($a) => in_array($a->status, ['no_show', 'booked', 'waiting', 'confirmed']))->values();
        $cancelledAppointments = $pastAppointments->filter(fn ($a) => $a->status === 'cancelled')->values();

        $prescriptions = Prescription::with([
            'doctor.user',
            'doctor.specialty',
            'doctor.clinic',
        ])
        ->where('patient_id', $user->id)
        ->orderByDesc('created_at')
        ->get();

        $medicalRecords = MedicalRecord::with(['doctor.user'])
        ->where('patient_id', $user->id)
        ->orderByDesc('record_date')
        ->get();

        $reviewsCount = DoctorReview::where('patient_id', $user->id)->count();

        return Inertia::render('patient/portal', [
            'patient' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone ?? '',
                'national_id' => $user->national_id ?? '',
                'avatar' => $user->avatar,
            ],
            'stats' => [
                'upcomingCount' => $upcomingAppointments->count(),
                'completedCount' => $completedAppointments->count(),
                'prescriptionsCount' => $prescriptions->count(),
                'reviewsCount' => $reviewsCount,
            ],
            'todayAppointment' => $todayAppointment,
            'upcomingAppointments' => $upcomingAppointments,
            'pastAppointments' => $pastAppointments,
            'completedAppointments' => $completedAppointments,
            'missedAppointments' => $missedAppointments,
            'cancelledAppointments' => $cancelledAppointments,
            'prescriptions' => $prescriptions,
            'medicalRecords' => $medicalRecords,
        ]);
    }

    /**
     * Store or update the patient's rating & review for a completed appointment.
     */
    public function storeReview(
        StoreDoctorReviewRequest $request,
        Appointment $appointment,
        DoctorReviewService $reviewService
    ) {
        $validated = $request->validated();

        $review = $reviewService->submitReview(
            $request->user(),
            $appointment,
            (int) $validated['rating'],
            $validated['comment'] ?? null
        );

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'شكراً لتقييمك! تم حفظ تقييمك وتحديث تقييم الطبيب بنجاح.',
                'review' => $review,
            ]);
        }

        return back()->with('success', 'شكراً لتقييمك! تم حفظ تقييمك للطبيب بنجاح.');
    }

    /**
     * Patient QR / Reception Self Check-In
     */
    public function checkIn(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $validated = $request->validate([
            'appointment_id' => 'required|exists:appointments,id',
            'facility_code' => 'required|string',
        ]);

        $appointment = Appointment::with(['facility', 'doctor.clinic'])->findOrFail($validated['appointment_id']);

        // Check ownership or admin
        if ($appointment->patient_id !== $user->id && $user->role !== 'admin') {
            abort(403, 'غير مصرح لك بتأكيد حضور هذا الموعد.');
        }

        $facility = $appointment->facility ?? $appointment->doctor?->clinic;
        $targetFacilityId = $facility ? $facility->id : null;

        // Clean scanned code
        $scannedCode = trim(strtoupper($validated['facility_code']));
        $isValid = false;

        if ($targetFacilityId) {
            $validPatterns = [
                (string) $targetFacilityId,
                'FAC-' . $targetFacilityId,
                'NASAQ-FAC-' . $targetFacilityId,
                'NASAQ-FACILITY-' . $targetFacilityId,
                'TEBBY-FAC-' . $targetFacilityId,
                'TEBBY-FACILITY-' . $targetFacilityId,
            ];

            if (in_array($scannedCode, $validPatterns) || str_contains($scannedCode, (string) $targetFacilityId)) {
                $isValid = true;
            }
        } else {
            $isValid = true;
        }

        if (!$isValid) {
            return back()->withErrors([
                'facility_code' => 'رمز الـ QR الذي مسحته لا يطابق منشأة موعدك الحالي. يرجى مسح كود الاستقبال لـ: ' . ($facility?->name ?? 'العيادة'),
            ]);
        }

        // Confirm Arrival: sets status to 'waiting', confirms stage 2 & stage 1, generates/updates queue ticket
        $appointment->confirmArrival($user->id);

        // Send WhatsApp notification (Template 3: Arrival Confirmed & Ticket)
        app(\App\Services\GupshupWhatsAppService::class)->notifyArrivalConfirmed($appointment);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'تم تأكيد وصولك بالعيادة بنجاح! رقم تذكرتك هو: #' . ($appointment->queueTicket?->ticket_number ?? '01'),
                'ticket_number' => $appointment->queueTicket?->ticket_number ?? 1,
                'status' => 'waiting',
            ]);
        }

        return back()->with('success', 'تم تأكيد حضورك في العيادة بنجاح! رقم تذكرتك هو: #' . ($appointment->queueTicket?->ticket_number ?? '01'));
    }
}

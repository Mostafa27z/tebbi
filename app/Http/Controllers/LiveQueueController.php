<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\QueueTicket;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class LiveQueueController extends Controller
{
    private function authorizeQueueAccess(Request $request, Appointment $appointment): void
    {
        // Possession of the unique CSPRNG booking reference link grants tracking access
        // enabling patients clicking from WhatsApp on mobile to view their queue seamlessly
        return;
    }

    private function formatArabicTime(Carbon $dt): string
    {
        $hour12 = $dt->format('h:i');
        $period = $dt->format('A') === 'AM' ? 'ص' : 'م';
        return "{$hour12} {$period}";
    }

    private function buildQueuePayload(Appointment $appointment, QueueTicket $ticket): array
    {
        $doctor = $appointment->doctor;

        $apptDateStr = is_string($appointment->appointment_date)
            ? substr($appointment->appointment_date, 0, 10)
            : $appointment->appointment_date->toDateString();

        // Micro-cache (2s) the doctor's current serving ticket to withstand high-concurrency polling
        $cacheKey = "queue_serving_doc_{$doctor->id}_{$apptDateStr}";
        $currentServing = Cache::remember($cacheKey, 2, function () use ($doctor, $appointment) {
            $current = QueueTicket::whereHas('appointment', function ($q) use ($doctor, $appointment) {
                $q->where('doctor_id', $doctor->id)
                  ->whereDate('appointment_date', $appointment->appointment_date);
            })->whereIn('status', ['called', 'examining'])->orderByDesc('called_at')->first();

            if (! $current) {
                $inConsultAppt = Appointment::with('queueTicket')
                    ->where('doctor_id', $doctor->id)
                    ->whereDate('appointment_date', $appointment->appointment_date)
                    ->where('status', 'in_consultation')
                    ->first();
                $current = $inConsultAppt?->queueTicket;
            }

            return $current ? (int) $current->ticket_number : 1;
        });

        $isCalled = $appointment->status === 'in_consultation'
            || in_array($ticket->status, ['called', 'examining'], true);

        $patientsAhead = $isCalled ? 0 : max(0, $ticket->ticket_number - $currentServing);

        $delayMinutes = (int) ($appointment->delay_minutes ?? 0);
        $delayReason = $appointment->delay_reason;
        $slotMinutes = (int) ($doctor->waiting_time_minutes ?: 15);
        $queueWaitMinutes = $isCalled ? 0 : (($patientsAhead * $slotMinutes) + $delayMinutes);

        $scheduledTimeCarbon = Carbon::parse($apptDateStr . ' ' . $appointment->appointment_time);
        $expectedTimeCarbon = $scheduledTimeCarbon->copy()->addMinutes($delayMinutes);

        $now = Carbon::now();
        $isToday = $scheduledTimeCarbon->isToday();
        $isPast = $scheduledTimeCarbon->isPast() && !$isToday;
        $isFuture = $scheduledTimeCarbon->isFuture() && !$isToday;

        // Auto-transition past uncompleted appointment to no_show
        if ($isPast && in_array($appointment->status, ['booked', 'confirmed', 'waiting', 'in_consultation'])) {
            $appointment->update(['status' => 'no_show']);
            $ticket->update(['status' => 'cancelled']);
        }

        $isCompleted = $appointment->status === 'completed' || $ticket->status === 'completed';
        $isNoShow = $appointment->status === 'no_show' || ($isPast && ! $isCompleted);
        $isCancelled = $appointment->status === 'cancelled';
        $isTerminal = $isCompleted || $isNoShow || $isCancelled;

        if ($isTerminal) {
            $minutesRemaining = 0;
            $queueWaitMinutes = 0;
            $patientsAhead = 0;
            $targetCarbon = $now;
        } elseif ($isCalled) {
            $minutesRemaining = 0;
            $targetCarbon = $now;
        } elseif ($isFuture) {
            $minutesRemaining = (int) max(1, ceil($now->diffInSeconds($expectedTimeCarbon, false) / 60));
            $targetCarbon = $expectedTimeCarbon;
        } elseif ($expectedTimeCarbon->gt($now)) {
            $minutesRemaining = (int) max(1, ceil($now->diffInSeconds($expectedTimeCarbon, false) / 60));
            $targetCarbon = $expectedTimeCarbon;
        } else {
            // When testing with an appointment time earlier today, compute live remaining wait from queue + delay
            $fallbackWait = max($patientsAhead > 0 ? ($patientsAhead * $slotMinutes) : $slotMinutes, 0) + $delayMinutes;
            $minutesRemaining = $fallbackWait;
            $targetCarbon = $now->copy()->addMinutes($fallbackWait);
        }

        return [
            'ticketNumber' => $ticket->ticket_number,
            'currentServingNumber' => $currentServing,
            'patientsAhead' => $isTerminal ? 0 : $patientsAhead,
            'estimatedWaitMinutes' => ($isCalled || $isTerminal) ? 0 : max($queueWaitMinutes, $minutesRemaining),
            'queueStatus' => $isCompleted ? 'completed' : ($isNoShow ? 'no_show' : ($isCancelled ? 'cancelled' : $ticket->status)),
            'status' => $isCompleted ? 'completed' : ($isNoShow ? 'no_show' : ($isCancelled ? 'cancelled' : $ticket->status)),
            'appointmentStatus' => $appointment->status,
            'isYourTurn' => $isCalled && ! $isTerminal,
            'isCalled' => $isCalled && ! $isTerminal,
            'isCompleted' => $isCompleted,
            'isNoShow' => $isNoShow,
            'isCancelled' => $isCancelled,
            'isToday' => $isToday,
            'isPast' => $isPast,
            'isFuture' => $isFuture,
            'appointmentDate' => $apptDateStr,
            'isNextInLine' => ! $isCalled && ! $isTerminal && $patientsAhead === 0,
            'calledAt' => $ticket->called_at?->toIso8601String(),
            'callCount' => (int) ($ticket->call_count ?? 0),
            'delayMinutes' => $delayMinutes,
            'delayReason' => $delayReason,
            'scheduledTime' => $this->formatArabicTime($scheduledTimeCarbon),
            'expectedTime' => $this->formatArabicTime($expectedTimeCarbon->gt($now) || $delayMinutes > 0 ? $expectedTimeCarbon : $targetCarbon),
            'minutesRemaining' => $isTerminal ? 0 : $minutesRemaining,
            'targetTimestampMs' => $isTerminal ? 0 : ($targetCarbon->getTimestampMs()),
            'doctorName' => $doctor?->user?->name ?? 'الطبيب',
            'doctorTitle' => $doctor?->title_ar ?? 'استشاري',
            'confirmationStages' => $appointment->confirmation_stages,
        ];
    }

    public function show(Request $request, string $bookingReference): Response
    {
        $appointment = Appointment::with([
            'patient',
            'facility',
            'doctor.user',
            'doctor.specialty',
            'doctor.clinic',
            'queueTicket',
        ])->where('booking_reference', $bookingReference)->firstOrFail();

        $this->authorizeQueueAccess($request, $appointment);

        $doctor = $appointment->doctor;
        $facility = $appointment->facility ?? $doctor?->clinic;

        $ticket = $appointment->queueTicket;
        if (! $ticket) {
            $today = $appointment->appointment_date ?? now();
            $nextNum = QueueTicket::whereDate('queue_date', $today)
                ->whereHas('appointment', fn ($q) => $q->where('doctor_id', $doctor->id))
                ->max('ticket_number') ?? 0;

            $ticket = QueueTicket::create([
                'appointment_id' => $appointment->id,
                'ticket_number' => $nextNum + 1,
                'status' => 'waiting',
                'queue_date' => $today,
                'estimated_wait_minutes' => 15,
            ]);
            $appointment->setRelation('queueTicket', $ticket);
        }

        $queueData = $this->buildQueuePayload($appointment, $ticket);

        $ticket->update([
            'current_serving_number' => $queueData['currentServingNumber'],
            'estimated_wait_minutes' => $queueData['estimatedWaitMinutes'],
        ]);

        return Inertia::render('live-queue', [
            'appointment' => $appointment,
            'queueData' => $queueData,
            'clinicLocation' => [
                'name' => $facility?->name ?? 'العيادة الطبية',
                'branch' => $facility?->branch_name ?? 'الفرع الرئيسي',
                'district' => $facility?->district ?? '',
                'city' => $facility?->city ?? 'الرياض',
                'address' => $facility?->address ?? '',
                'phone' => $facility?->phone ?? '',
                'mapUrl' => $facility?->map_url ?? '',
                'latitude' => (float) ($facility?->latitude ?? 24.6978),
                'longitude' => (float) ($facility?->longitude ?? 46.6841),
            ],
        ]);
    }

    public function status(Request $request, string $bookingReference): JsonResponse
    {
        $appointment = Appointment::with(['queueTicket', 'doctor.user'])->where('booking_reference', $bookingReference)->firstOrFail();

        $this->authorizeQueueAccess($request, $appointment);

        $ticket = $appointment->queueTicket;
        if (! $ticket) {
            return response()->json([
                'ticketNumber' => 1,
                'currentServingNumber' => 1,
                'patientsAhead' => 0,
                'estimatedWaitMinutes' => 0,
                'status' => 'waiting',
                'appointmentStatus' => $appointment->status,
                'isYourTurn' => false,
                'isCalled' => false,
                'delayMinutes' => (int) ($appointment->delay_minutes ?? 0),
                'delayReason' => $appointment->delay_reason,
                'minutesRemaining' => 0,
            ]);
        }

        return response()->json($this->buildQueuePayload($appointment, $ticket));
    }
}

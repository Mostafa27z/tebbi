<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\DoctorProfile;
use App\Models\DoctorReview;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DoctorReviewService
{
    /**
     * Create or update a patient's review for a completed appointment
     * and atomically refresh the doctor's rating & review_count.
     */
    public function submitReview(User $patient, Appointment $appointment, int $rating, ?string $comment = null): DoctorReview
    {
        if ((int) $appointment->patient_id !== (int) $patient->id) {
            abort(403, 'غير مصرح لك بتقييم هذا الموعد.');
        }

        if ($appointment->status !== 'completed') {
            throw ValidationException::withMessages([
                'appointment' => 'يمكن تقييم الطبيب فقط بعد اكتمال الكشف الطبي.',
            ]);
        }

        return DB::transaction(function () use ($patient, $appointment, $rating, $comment): DoctorReview {
            $cleanComment = $comment !== null ? trim($comment) : null;
            if ($cleanComment === '') {
                $cleanComment = null;
            }

            $review = DoctorReview::updateOrCreate(
                ['appointment_id' => $appointment->id],
                [
                    'doctor_profile_id' => $appointment->doctor_id,
                    'patient_id' => $patient->id,
                    'facility_id' => $appointment->facility_id,
                    'rating' => $rating,
                    'comment' => $cleanComment,
                ]
            );

            $this->recalculateDoctorRating((int) $appointment->doctor_id);

            return $review->fresh();
        });
    }

    /**
     * Recalculate real average rating & review count on doctor_profiles.
     */
    public function recalculateDoctorRating(int $doctorProfileId): void
    {
        $stats = DoctorReview::where('doctor_profile_id', $doctorProfileId)
            ->selectRaw('COUNT(*) as review_count, AVG(rating) as avg_rating')
            ->first();

        $count = (int) ($stats->review_count ?? 0);
        $avg = $count > 0 ? round((float) $stats->avg_rating, 1) : 0.0;

        DoctorProfile::where('id', $doctorProfileId)->update([
            'rating' => $avg,
            'review_count' => $count,
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Prescription;
use App\Services\PrescriptionViewPresenter;
use App\Services\ScopeResolver;
use Illuminate\Http\Request;
use Illuminate\View\View;

class PrescriptionPdfController extends Controller
{
    /**
     * Display the hospital-branded prescription PDF view.
     */
    public function show(
        Request $request,
        Prescription $prescription,
        PrescriptionViewPresenter $presenter
    ): View {
        $prescription->loadMissing([
            'appointment.facility.group',
            'appointment.patient',
            'doctor.user',
            'doctor.specialty',
            'doctor.clinic.group',
            'patient',
        ]);

        $this->authorizePrescriptionAccess($request, $prescription);

        return view('pdf.prescription', [
            'rx' => $presenter->present($prescription),
        ]);
    }

    /**
     * Authorize that the current requester has access to this prescription.
     */
    private function authorizePrescriptionAccess(Request $request, Prescription $prescription): void
    {
        $user = $request->user();

        if ($user && $user->role === 'admin') {
            return;
        }

        if ($user && (int) $user->id === (int) $prescription->patient_id) {
            return;
        }

        if ($user && $user->doctorProfile && (int) $user->doctorProfile->id === (int) $prescription->doctor_id) {
            return;
        }

        $facilityId = $prescription->appointment?->facility_id ?? $prescription->doctor?->clinic_id;
        if ($user && $facilityId) {
            $resolver = new ScopeResolver();
            if ($resolver->canManageFacility($user, $facilityId) || $user->isReceptionist($facilityId)) {
                return;
            }
        }

        if ($request->query('verify') && $request->query('verify') === $prescription->prescription_code) {
            return;
        }

        abort(403, 'غير مصرح لك باستعراض هذه الوصفة الطبية.');
    }
}

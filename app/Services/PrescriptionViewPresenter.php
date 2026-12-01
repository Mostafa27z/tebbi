<?php

namespace App\Services;

use App\Models\Prescription;

class PrescriptionViewPresenter
{
    /**
     * Transform a Prescription model into a clean, view-ready structure
     * with zero business logic required inside Blade templates.
     */
    public function present(Prescription $prescription): array
    {
        $appointment = $prescription->appointment;
        $facility = $appointment?->facility ?? $prescription->doctor?->clinic;
        $group = $facility?->group;
        $doctor = $prescription->doctor;
        $patient = $prescription->patient;

        $logoUrl = $facility?->logo_url ?: $group?->logo_url ?: null;
        $groupName = ($group?->name_ar && $group->name_ar !== $facility?->name)
            ? $group->name_ar
            : null;

        $address = $facility?->address
            ?: ($facility?->district
                ? trim($facility->district . ($facility->city ? ' - ' . $facility->city : ''))
                : 'المملكة العربية السعودية');

        return [
            'meta' => [
                'code' => $prescription->prescription_code,
                'issued_date' => $prescription->created_at ? $prescription->created_at->format('Y-m-d') : date('Y-m-d'),
                'issued_time' => $prescription->created_at ? $prescription->created_at->format('h:i A') : date('h:i A'),
                'booking_reference' => $appointment?->booking_reference,
            ],
            'facility' => [
                'name' => $facility?->name ?? 'مستشفى الرعاية الطبية',
                'branch_name' => $facility?->branch_name,
                'group_name' => $groupName,
                'logo_url' => $logoUrl,
                'moh_license_no' => ! empty($facility?->moh_license_no) ? $facility->moh_license_no : null,
                'address' => $address,
                'phone' => $facility?->phone ?: null,
                'emergency_phone' => $facility?->emergency_phone ?? '937',
            ],
            'patient' => [
                'name' => $patient?->name ?? 'مريض غير مسجل',
                'national_id' => $patient?->national_id ?: '—',
                'phone' => $patient?->phone ?: '—',
            ],
            'doctor' => [
                'name' => $doctor?->user?->name ?? 'طبيب استشاري',
                'specialty' => $doctor?->specialty?->name_ar ?? 'الطب العام',
                'license_no' => ! empty($doctor?->license_no) ? $doctor->license_no : null,
            ],
            'diagnosis' => ! empty(trim((string) $prescription->diagnosis))
                ? trim((string) $prescription->diagnosis)
                : null,
            'doctor_notes' => ! empty(trim((string) $prescription->doctor_notes))
                ? trim((string) $prescription->doctor_notes)
                : null,
            'medications' => $this->normalizeMedications($prescription->medications),
        ];
    }

    /**
     * Normalize raw medications JSON into consistent associative rows.
     */
    private function normalizeMedications(mixed $raw): array
    {
        if (! is_array($raw)) {
            return [];
        }

        $normalized = [];
        foreach ($raw as $item) {
            if (is_array($item)) {
                $name = trim((string) ($item['name'] ?? $item['medication_name'] ?? ''));
                if ($name === '') {
                    continue;
                }

                $normalized[] = [
                    'name' => $name,
                    'dosage' => trim((string) ($item['dosage'] ?? $item['dose'] ?? '')),
                    'frequency' => trim((string) ($item['frequency'] ?? '')),
                    'duration' => trim((string) ($item['duration'] ?? '')),
                    'instructions' => trim((string) ($item['instructions'] ?? $item['notes'] ?? '')),
                ];
            } else {
                $name = trim((string) $item);
                if ($name === '') {
                    continue;
                }

                $normalized[] = [
                    'name' => $name,
                    'dosage' => '',
                    'frequency' => '',
                    'duration' => '',
                    'instructions' => '',
                ];
            }
        }

        return $normalized;
    }
}

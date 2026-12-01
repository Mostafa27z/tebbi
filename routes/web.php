<?php

use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\Connect\CredentialController;
use App\Http\Controllers\DoctorDashboardController;
use App\Http\Controllers\FacilityDashboardController;
use App\Http\Controllers\GroupDashboardController;
use App\Http\Controllers\GroupLandingController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\LiveQueueController;
use App\Http\Controllers\PatientPortalController;
use App\Http\Controllers\PrescriptionPdfController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Public Routes (Accessible by all visitors)
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/doctors', [HomeController::class, 'doctors'])->name('doctors.index');
Route::get('/specialties', [HomeController::class, 'specialties'])->name('specialties.index');
Route::get('/about', [HomeController::class, 'about'])->name('about');

Route::post('/appointments/book', [BookingController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('appointments.book');

Route::get('/api/doctors/{doctor}/booked-slots', [BookingController::class, 'bookedSlots'])
    ->name('doctors.booked-slots');

// Live Queue Tracker (Accessible directly via unique Booking Reference from WhatsApp / SMS / Portal)
Route::get('/queue/{bookingReference}', [LiveQueueController::class, 'show'])->name('queue.show');
Route::get('/live-queue/{bookingReference}', [LiveQueueController::class, 'show'])->name('queue.live-alias');
Route::get('/api/queue/{bookingReference}/status', [LiveQueueController::class, 'status'])
    ->middleware('throttle:60,1')
    ->name('queue.status');

// Hospital Branded Prescription PDF (View, Print, Download)
Route::get('/prescriptions/{prescription}/pdf', [\App\Http\Controllers\PrescriptionPdfController::class, 'show'])
    ->name('prescriptions.pdf');

// Error Pages Preview & Direct Access Routes (404, 403, 500, 419, 503)
Route::get('/error/{code?}', function ($code = 404) {
    $validCodes = [400, 403, 404, 419, 500, 503];
    $status = in_array((int) $code, $validCodes) ? (int) $code : 404;
    return \Inertia\Inertia::render('error/index', [
        'status' => $status,
    ]);
})->name('error.preview');

// Patient Protected Routes
Route::middleware(['auth', 'role:patient'])->group(function () {
    Route::get('/patient/portal', [PatientPortalController::class, 'index'])->name('patient.portal');
});

// Doctor Protected Routes
Route::middleware(['auth', 'role:doctor'])->group(function () {
    Route::get('/doctor/dashboard', [DoctorDashboardController::class, 'index'])->name('doctor.dashboard');
    Route::post('/doctor/queue/call-next', [DoctorDashboardController::class, 'callNext'])->name('doctor.queue.call-next');
    Route::post('/doctor/appointments/{appointmentId}/consultation', [DoctorDashboardController::class, 'saveConsultation'])->name('doctor.appointments.consultation');
});

// Central Admin Protected Routes (Analytics & Dedicated Section Pages)
Route::middleware(['auth', 'role:admin'])->group(function () {
    Route::get('/admin', fn() => redirect()->route('admin.analytics'));
    Route::get('/admin/dashboard', fn() => redirect()->route('admin.analytics'));
    Route::get('/admin/analytics', [AdminDashboardController::class, 'analytics'])->name('admin.analytics');
    Route::get('/api/admin/analytics', [AdminDashboardController::class, 'analyticsData'])->name('admin.analytics.data');
    Route::get('/admin/groups', [AdminDashboardController::class, 'groups'])->name('admin.groups');
    Route::get('/admin/clinics', [AdminDashboardController::class, 'clinics'])->name('admin.clinics');
    Route::get('/admin/admins', [AdminDashboardController::class, 'admins'])->name('admin.admins');
    Route::get('/admin/doctors', [AdminDashboardController::class, 'doctors'])->name('admin.doctors');
    Route::get('/admin/specialties', [AdminDashboardController::class, 'specialties'])->name('admin.specialties');
    Route::get('/admin/appointments', [AdminDashboardController::class, 'appointments'])->name('admin.appointments');
    Route::get('/admin/api-integrations', [AdminDashboardController::class, 'apiIntegrations'])->name('admin.api-integrations');
    Route::post('/admin/api-credentials', [CredentialController::class, 'storeForAdmin'])->name('admin.api-credentials.store');
    Route::post('/admin/api-credentials/{credential}/revoke', [CredentialController::class, 'revoke'])->name('admin.api-credentials.revoke');
    Route::delete('/admin/api-credentials/{credential}', [CredentialController::class, 'destroy'])->name('admin.api-credentials.destroy');
    Route::get('/admin/api-docs', [AdminDashboardController::class, 'apiDocs'])->name('admin.api-docs');

    // Medical Group Management (المجمعات الطبية)
    Route::post('/admin/groups', [AdminDashboardController::class, 'storeGroup'])->name('admin.groups.store');
    Route::put('/admin/groups/{group}', [AdminDashboardController::class, 'updateGroup'])->name('admin.groups.update');
    Route::delete('/admin/groups/{group}', [AdminDashboardController::class, 'deleteGroup'])->name('admin.groups.delete');

    // Scoped Roles & Staff Management (إدارة المشرفين والصلاحيات)
    Route::post('/admin/role-assignments', [AdminDashboardController::class, 'storeRoleAssignment'])->name('admin.role-assignments.store');
    Route::delete('/admin/role-assignments/{roleAssignment}', [AdminDashboardController::class, 'deleteRoleAssignment'])->name('admin.role-assignments.delete');

    // Doctor Multi-Facility Assignments (توزيع الأطباء على الفروع)
    Route::post('/admin/doctor-facilities', [AdminDashboardController::class, 'storeDoctorFacility'])->name('admin.doctor-facilities.store');
    Route::delete('/admin/doctor-facilities/{doctorFacility}', [AdminDashboardController::class, 'deleteDoctorFacility'])->name('admin.doctor-facilities.delete');

    // Hospital / Clinic Management
    Route::post('/admin/clinics', [AdminDashboardController::class, 'storeClinic'])->name('admin.clinics.store');
    Route::put('/admin/clinics/{clinic}', [AdminDashboardController::class, 'updateClinic'])->name('admin.clinics.update');
    Route::post('/admin/clinics/{clinic}/toggle', [AdminDashboardController::class, 'toggleClinic'])->name('admin.clinics.toggle');
    Route::post('/admin/clinics/{clinic}/toggle-verify', [AdminDashboardController::class, 'toggleClinicVerification'])->name('admin.clinics.toggle-verify');

    // Doctor Management & Creation
    Route::post('/admin/doctors', [AdminDashboardController::class, 'storeDoctor'])->name('admin.doctors.store');
    Route::post('/admin/doctors/{doctor}/toggle-approval', [AdminDashboardController::class, 'toggleDoctorApproval'])->name('admin.doctors.toggle-approval');
    Route::put('/admin/doctors/{doctor}', [AdminDashboardController::class, 'updateDoctor'])->name('admin.doctors.update');

    // Specialty Management
    Route::post('/admin/specialties', [AdminDashboardController::class, 'storeSpecialty'])->name('admin.specialties.store');
    Route::put('/admin/specialties/{specialty}', [AdminDashboardController::class, 'updateSpecialty'])->name('admin.specialties.update');
    Route::delete('/admin/specialties/{specialty}', [AdminDashboardController::class, 'deleteSpecialty'])->name('admin.specialties.delete');

    // Appointment Status & Payment Updates
    Route::post('/admin/appointments/{appointment}/confirm-booking', [AdminDashboardController::class, 'confirmBooking'])->name('admin.appointments.confirm-booking');
    Route::match(['put', 'post'], '/admin/appointments/{appointment}/status', [AdminDashboardController::class, 'updateAppointmentStatus'])->name('admin.appointments.update-status');
});

// Medical Group Admin Routes (مدير المجمع الطبي)
Route::middleware(['auth'])->group(function () {
    Route::get('/group/dashboard', [GroupDashboardController::class, 'index'])->name('group.dashboard');
    Route::get('/group/facilities', [GroupDashboardController::class, 'facilities'])->name('group.facilities');
    Route::get('/group/doctors', [GroupDashboardController::class, 'doctors'])->name('group.doctors');
    Route::get('/group/specialties', [GroupDashboardController::class, 'specialties'])->name('group.specialties');
    Route::get('/group/staff', [GroupDashboardController::class, 'staff'])->name('group.staff');
    Route::post('/group/{group}/facilities', [GroupDashboardController::class, 'storeFacility'])->name('group.facilities.store');
    Route::post('/group/{group}/facilities/{facility}/specialties', [GroupDashboardController::class, 'syncFacilitySpecialties'])->name('group.facilities.specialties');
    Route::post('/group/{group}/doctors', [GroupDashboardController::class, 'storeDoctor'])->name('group.doctors.store');
    Route::post('/group/{group}/specialties', [GroupDashboardController::class, 'storeSpecialty'])->name('group.specialties.store');
    Route::put('/group/{group}/specialties/{specialty}', [GroupDashboardController::class, 'updateSpecialty'])->name('group.specialties.update');
    Route::post('/group/{group}/staff', [GroupDashboardController::class, 'storeFacilityStaff'])->name('group.staff.store');
});

// Dedicated Medical Group Public Profile & Promotional Doctor Showcase (must be after /group/dashboard routes)
Route::get('/group/{slug}', [GroupLandingController::class, 'show'])
    ->where('slug', '^(?!dashboard$|facilities$|doctors$|specialties$|staff$).+')
    ->name('group.landing');
Route::get('/groups/{slug}', fn ($slug) => redirect()->route('group.landing', ['slug' => $slug]));

// Facility Admin & Reception Routes (مدير المستشفى/العيادة والاستقبال)
Route::middleware(['auth'])->group(function () {
    Route::get('/facility/overview', [FacilityDashboardController::class, 'overview'])->name('facility.overview');
    Route::get('/api/facility/overview', [FacilityDashboardController::class, 'overviewData'])->name('facility.overview.data');
    Route::get('/facility/dashboard', [FacilityDashboardController::class, 'index'])->name('facility.dashboard');
    Route::get('/facility/dashboard/active', [FacilityDashboardController::class, 'indexActive'])->name('facility.dashboard.active');
    Route::get('/facility/dashboard/today', [FacilityDashboardController::class, 'indexToday'])->name('facility.dashboard.today');
    Route::get('/facility/dashboard/all', [FacilityDashboardController::class, 'indexAll'])->name('facility.dashboard.all');
    Route::get('/facility/dashboard/date/{date}', [FacilityDashboardController::class, 'indexByDate'])
        ->where('date', '\d{4}-\d{2}-\d{2}')
        ->name('facility.dashboard.date');

    // Dedicated JSON Queue Endpoints per View (prevents tab overlap & stale-poll overwrites)
    Route::get('/api/facility/queue/active', [FacilityDashboardController::class, 'queueActive'])->name('facility.queue.active');
    Route::get('/api/facility/queue/today', [FacilityDashboardController::class, 'queueToday'])->name('facility.queue.today');
    Route::get('/api/facility/queue/all', [FacilityDashboardController::class, 'queueAll'])->name('facility.queue.all');
    Route::get('/api/facility/queue/date/{date}', [FacilityDashboardController::class, 'queueByDate'])
        ->where('date', '\d{4}-\d{2}-\d{2}')
        ->name('facility.queue.date');
    Route::get('/api/facility/live-sync', [FacilityDashboardController::class, 'liveSync'])->name('facility.live-sync');
    Route::get('/facility/doctors', [FacilityDashboardController::class, 'doctors'])->name('facility.doctors');
    Route::post('/facility/doctors', [FacilityDashboardController::class, 'storeDoctor'])->name('facility.doctors.store');
    Route::put('/facility/doctors/{doctor}', [FacilityDashboardController::class, 'updateDoctor'])->name('facility.doctors.update');
    Route::delete('/facility/doctors/{doctor}', [FacilityDashboardController::class, 'destroyDoctor'])->name('facility.doctors.destroy');
    Route::get('/facility/specialties', [FacilityDashboardController::class, 'specialties'])->name('facility.specialties');
    Route::post('/facility/specialties', [FacilityDashboardController::class, 'storeSpecialtyAndSectors'])->name('facility.specialties.store');
    Route::get('/facility/appointments', [FacilityDashboardController::class, 'appointments'])->name('facility.appointments');
    Route::post('/facility/{facility}/walkin-ticket', [FacilityDashboardController::class, 'issueWalkInTicket'])->name('facility.walkin');
    Route::post('/facility/appointments/{appointment}/confirm-booking', [FacilityDashboardController::class, 'confirmBooking'])->name('facility.appointments.confirm-booking');
    Route::post('/facility/appointments/{appointment}/check-in', [FacilityDashboardController::class, 'markArrived'])->name('facility.appointments.check-in');
    Route::post('/facility/appointments/{appointment}/status', [FacilityDashboardController::class, 'updateStatus'])->name('facility.appointments.status');
    Route::post('/facility/appointments/{appointment}/payment', [FacilityDashboardController::class, 'updatePayment'])->name('facility.appointments.payment');
    Route::post('/facility/appointments/{appointment}/no-show', [FacilityDashboardController::class, 'markNoShow'])->name('facility.appointments.no-show');
    Route::post('/facility/doctors/{doctor}/toggle-presence', [FacilityDashboardController::class, 'toggleDoctorPresence'])->name('facility.doctors.toggle-presence');

    // Receptionist Management (إدارة موظفي الاستقبال)
    Route::get('/facility/receptionists', [FacilityDashboardController::class, 'receptionists'])->name('facility.receptionists');
    Route::post('/facility/receptionists', [FacilityDashboardController::class, 'storeReceptionist'])->name('facility.receptionists.store');
    Route::put('/facility/receptionists/{roleAssignment}', [FacilityDashboardController::class, 'updateReceptionist'])->name('facility.receptionists.update');
    Route::delete('/facility/receptionists/{roleAssignment}', [FacilityDashboardController::class, 'destroyReceptionist'])->name('facility.receptionists.destroy');

    // Connect API Keys & Developer Documentation for Facility
    Route::get('/facility/api-keys', [FacilityDashboardController::class, 'apiKeys'])->name('facility.api-keys');
    Route::post('/facility/api-keys', [CredentialController::class, 'storeForFacility'])->name('facility.api-keys.store');
    Route::post('/facility/api-keys/{credential}/revoke', [CredentialController::class, 'revoke'])->name('facility.api-keys.revoke');
    Route::delete('/facility/api-keys/{credential}', [CredentialController::class, 'destroy'])->name('facility.api-keys.destroy');
    Route::get('/facility/api-docs', [FacilityDashboardController::class, 'apiDocs'])->name('facility.api-docs');
});

// Doctor Operational Dashboard & Live Consultation Routes (لوحة الطبيب وإدارة الكشوفات)
Route::middleware(['auth', 'role:doctor'])->group(function () {
    Route::get('/doctor/overview', [DoctorDashboardController::class, 'overview'])->name('doctor.overview');
    Route::get('/api/doctor/overview', [DoctorDashboardController::class, 'overviewData'])->name('doctor.overview.data');
    Route::get('/doctor/dashboard', [DoctorDashboardController::class, 'index'])->name('doctor.dashboard');
    Route::get('/doctor/services', [DoctorDashboardController::class, 'services'])->name('doctor.services');
    Route::post('/doctor/services', [DoctorDashboardController::class, 'storeService'])->name('doctor.services.store');
    Route::put('/doctor/services/{doctorService}', [DoctorDashboardController::class, 'updateService'])->name('doctor.services.update');
    Route::post('/doctor/services/{doctorService}/toggle', [DoctorDashboardController::class, 'toggleService'])->name('doctor.services.toggle');
    Route::delete('/doctor/services/{doctorService}', [DoctorDashboardController::class, 'destroyService'])->name('doctor.services.destroy');
    Route::put('/doctor/slot-capacity', [DoctorDashboardController::class, 'updateSlotCapacity'])->name('doctor.slot-capacity.update');
    Route::get('/doctor/history', [DoctorDashboardController::class, 'history'])->name('doctor.history');
    Route::get('/doctor/schedule', [DoctorDashboardController::class, 'schedule'])->name('doctor.schedule');
    Route::post('/doctor/schedule/shifts', [DoctorDashboardController::class, 'storeScheduleShift'])->name('doctor.schedule.shifts.store');
    Route::put('/doctor/schedule/shifts/{schedule}', [DoctorDashboardController::class, 'updateScheduleShift'])->name('doctor.schedule.shifts.update');
    Route::post('/doctor/schedule/shifts/{schedule}/toggle', [DoctorDashboardController::class, 'toggleScheduleShift'])->name('doctor.schedule.shifts.toggle');
    Route::delete('/doctor/schedule/shifts/{schedule}', [DoctorDashboardController::class, 'destroyScheduleShift'])->name('doctor.schedule.shifts.destroy');
    Route::post('/doctor/schedule/copy-day', [DoctorDashboardController::class, 'copyScheduleDay'])->name('doctor.schedule.copy-day');
    Route::post('/doctor/queue/call-next', [DoctorDashboardController::class, 'callNext'])->name('doctor.call-next');
    Route::post('/doctor/appointments/{appointment}/start', [DoctorDashboardController::class, 'startConsultation'])->name('doctor.appointments.start');
    Route::post('/doctor/appointments/{appointment}/complete', [DoctorDashboardController::class, 'completeConsultation'])->name('doctor.appointments.complete');
    Route::post('/doctor/appointments/{appointment}/consultation', [DoctorDashboardController::class, 'saveConsultation'])->name('doctor.appointments.consultation');
    Route::post('/doctor/appointments/{appointment}/delay', [DoctorDashboardController::class, 'addDelay'])->name('doctor.appointments.delay');
    Route::post('/doctor/toggle-availability', [DoctorDashboardController::class, 'toggleAvailability'])->name('doctor.toggle-availability');
});

// Patient Portal Routes (بوابة المريض والتتبع الحي والخرائط وتأكيد الحضور الذكي والتقييم)
Route::middleware(['auth'])->group(function () {
    Route::get('/portal', fn() => redirect()->route('patient.portal'));
    Route::get('/patient/portal', [PatientPortalController::class, 'index'])->name('patient.portal');
    Route::post('/patient/check-in', [PatientPortalController::class, 'checkIn'])->name('patient.check-in');
    Route::post('/patient/appointments/{appointment}/review', [PatientPortalController::class, 'storeReview'])->name('patient.appointments.review');
});

// Hospital Branded Prescription PDF (طباعة وعرض الوصفة الطبية المعتمدة للمنشأة)
Route::get('/prescriptions/{prescription}/pdf', [PrescriptionPdfController::class, 'show'])->name('prescriptions.pdf');

// Dashboard Route - Smart Role-based Redirect
Route::middleware(['auth'])->get('/dashboard', function () {
    $user = auth()->user();
    if ($user->role === 'admin') {
        return redirect()->route('admin.analytics');
    }
    if ($user->isGroupAdmin()) {
        return redirect()->route('group.dashboard');
    }
    if ($user->isFacilityAdmin() || $user->isReceptionist()) {
        return redirect()->route('facility.dashboard');
    }
    if ($user->role === 'doctor') {
        return redirect()->route('doctor.dashboard');
    }
    return redirect()->route('patient.portal');
})->name('dashboard');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

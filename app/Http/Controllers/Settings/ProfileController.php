<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Services\ScopeResolver;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        if ($user->role === 'doctor') {
            $user->loadMissing(['doctorProfile.specialty', 'doctorProfile.clinic']);
        } else {
            $user->loadMissing('roleAssignments');
        }

        $returnUrl = match (true) {
            $user->isSuperAdmin() => '/admin/analytics',
            $user->isGroupAdmin() => '/group/dashboard',
            $user->isFacilityAdmin() || $user->isReceptionist() => '/facility/dashboard',
            $user->role === 'doctor' => '/doctor/dashboard',
            default => '/patient/portal',
        };

        $returnLabel = match (true) {
            $user->isSuperAdmin() => 'لوحة إدارة المنصة',
            $user->isGroupAdmin() => 'لوحة إدارة المجمع الطبي',
            $user->isFacilityAdmin() => 'لوحة إدارة المنشأة الطبية',
            $user->isReceptionist() => 'لوحة الاستقبال والعيادات',
            $user->role === 'doctor' => 'لوحة تحكم الطبيب',
            default => 'بوابة المريض والملف الطبي',
        };

        $scopeResolver = new ScopeResolver();
        $managedFacilityIds = $scopeResolver->manageableFacilityIds($user);
        $facilities = $managedFacilityIds->isNotEmpty()
            ? Facility::whereIn('id', $managedFacilityIds)->with('group')->get()
            : collect();

        $selectedFacilityId = $request->input('facility_id');
        $currentFacility = null;
        if ($selectedFacilityId) {
            $currentFacility = $facilities->firstWhere('id', (int) $selectedFacilityId);
        }
        if (!$currentFacility && $facilities->isNotEmpty()) {
            $currentFacility = $facilities->first();
        }

        $canManageFacility = $currentFacility ? $scopeResolver->canManageFacility($user, $currentFacility->id) : false;

        $profileUserData = array_merge($user->toArray(), [
            'is_super_admin' => $user->isSuperAdmin(),
            'is_group_admin' => $user->isGroupAdmin(),
            'is_facility_admin' => $user->isFacilityAdmin(),
            'is_receptionist' => $user->isReceptionist(),
        ]);

        return Inertia::render('settings/profile', [
            'profileUser' => $profileUserData,
            'doctorProfile' => $user->role === 'doctor' ? $user->doctorProfile : null,
            'returnUrl' => $returnUrl,
            'returnLabel' => $returnLabel,
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'facilities' => $canManageFacility ? $facilities : [],
            'currentFacility' => $canManageFacility ? $currentFacility : null,
            'canManageFacility' => $canManageFacility,
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $userData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
        ];

        foreach (['phone', 'national_id', 'gender', 'dob'] as $field) {
            if (array_key_exists($field, $validated)) {
                $userData[$field] = $validated[$field];
            }
        }

        $user->fill($userData);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        if ($user->role === 'doctor') {
            $doctorData = [];

            if (array_key_exists('title_ar', $validated) && !empty($validated['title_ar'])) {
                $doctorData['title_ar'] = $validated['title_ar'];
            }
            foreach (['subspecialty', 'bio', 'license_no'] as $nullableStrField) {
                if (array_key_exists($nullableStrField, $validated)) {
                    $doctorData[$nullableStrField] = $validated[$nullableStrField];
                }
            }
            foreach (['experience_years', 'waiting_time_minutes', 'slot_auto_confirm_limit', 'slot_waitlist_limit'] as $intField) {
                if (array_key_exists($intField, $validated) && $validated[$intField] !== null) {
                    $doctorData[$intField] = (int) $validated[$intField];
                }
            }
            if (array_key_exists('consultation_fee', $validated) && $validated['consultation_fee'] !== null) {
                $doctorData['consultation_fee'] = (float) $validated['consultation_fee'];
            }

            if (!empty($doctorData) && $user->doctorProfile) {
                $user->doctorProfile->update($doctorData);
            }
        }

        return to_route('profile.edit')->with('success', 'تم حفظ وتحديث بيانات الملف الشخصي بنجاح');
    }

    /**
     * Update the authenticated doctor's professional medical profile.
     */
    public function updateDoctorProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->role !== 'doctor' || !$user->doctorProfile) {
            abort(403, 'هذا الإجراء مخصص لحسابات الأطباء المعتمدين فقط.');
        }

        $validated = $request->validate([
            'title_ar' => ['required', 'string', 'max:255'],
            'subspecialty' => ['nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'experience_years' => ['required', 'integer', 'min:0', 'max:70'],
            'consultation_fee' => ['required', 'numeric', 'min:0', 'max:999999.99'],
            'waiting_time_minutes' => ['required', 'integer', 'min:1', 'max:240'],
            'license_no' => ['nullable', 'string', 'max:100'],
            'slot_auto_confirm_limit' => ['required', 'integer', 'min:1', 'max:50'],
            'slot_waitlist_limit' => ['required', 'integer', 'min:0', 'max:50'],
        ], [
            'title_ar.required' => 'اللقب المهني مطلوب.',
            'experience_years.required' => 'سنوات الخبرة مطلوبة.',
            'consultation_fee.required' => 'سعر الكشف مطلوب.',
            'waiting_time_minutes.required' => 'متوسط وقت الكشف مطلوب.',
            'slot_auto_confirm_limit.required' => 'طاقة الحجز الفوري مطلوبة.',
            'slot_waitlist_limit.required' => 'طاقة قائمة الانتظار مطلوبة.',
        ]);

        $user->doctorProfile->update([
            'title_ar' => trim($validated['title_ar']),
            'subspecialty' => isset($validated['subspecialty']) && trim((string) $validated['subspecialty']) !== ''
                ? trim((string) $validated['subspecialty'])
                : null,
            'bio' => isset($validated['bio']) && trim((string) $validated['bio']) !== ''
                ? trim((string) $validated['bio'])
                : null,
            'experience_years' => (int) $validated['experience_years'],
            'consultation_fee' => (float) $validated['consultation_fee'],
            'waiting_time_minutes' => (int) $validated['waiting_time_minutes'],
            'license_no' => isset($validated['license_no']) && trim((string) $validated['license_no']) !== ''
                ? trim((string) $validated['license_no'])
                : null,
            'slot_auto_confirm_limit' => (int) $validated['slot_auto_confirm_limit'],
            'slot_waitlist_limit' => (int) $validated['slot_waitlist_limit'],
        ]);

        return to_route('profile.edit')->with('success', 'تم حفظ وتحديث بيانات الملف الطبي المهني بنجاح');
    }

    /**
     * Upload or update user avatar.
     */
    public function uploadAvatar(Request $request): RedirectResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpeg,png,jpg,webp', 'max:3072'],
        ], [
            'avatar.required' => 'يرجى اختيار ملف صورة صالح.',
            'avatar.image' => 'يجب أن يكون الملف صورة صحيحة.',
            'avatar.mimes' => 'صيغ الصور المسموحة هي: jpeg, png, jpg, webp.',
            'avatar.max' => 'الحد الأقصى لحجم الصورة هو 3 ميجابايت.',
        ]);

        $user = $request->user();

        // Delete old avatar if stored locally
        if ($user->avatar && str_starts_with($user->avatar, '/storage/avatars/')) {
            $oldPath = str_replace('/storage/', '', $user->avatar);
            Storage::disk('public')->delete($oldPath);
        }

        $path = $this->processAndStoreImage($request->file('avatar'), 'avatars', 300);
        $user->avatar = '/storage/' . $path;
        $user->save();

        return to_route('profile.edit')->with('success', 'تم تحديث صورتك الشخصية بنجاح');
    }

    /**
     * Delete user avatar and revert to default initials.
     */
    public function deleteAvatar(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->avatar && str_starts_with($user->avatar, '/storage/avatars/')) {
            $oldPath = str_replace('/storage/', '', $user->avatar);
            Storage::disk('public')->delete($oldPath);
        }

        $user->avatar = null;
        $user->save();

        return to_route('profile.edit')->with('success', 'تمت إزالة الصورة الشخصية واستعادة المظهر الافتراضي بنجاح');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    /**
     * Update facility profile & basic settings.
     */
    public function updateFacility(Request $request): RedirectResponse
    {
        $user = $request->user();
        $facilityId = (int) $request->input('facility_id');
        $facility = Facility::findOrFail($facilityId);

        $resolver = new ScopeResolver();
        if (!$resolver->canManageFacility($user, $facility->id)) {
            abort(403, 'غير مصرح لك بتعديل بيانات هذه المنشأة.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'branch_name' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'string', 'in:hospital,clinic'],
            'moh_license_no' => ['nullable', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'map_url' => ['nullable', 'string', 'max:1000'],
        ], [
            'name.required' => 'اسم المنشأة مطلوب.',
            'type.required' => 'نوع المنشأة مطلوب.',
            'city.required' => 'المدينة مطلوبة.',
        ]);

        $facility->update($validated);

        return to_route('profile.edit', ['facility_id' => $facility->id, 'tab' => 'facility'])
            ->with('success', 'تم حفظ وتحديث بيانات المنشأة الطبية بنجاح');
    }

    /**
     * Upload or update facility logo.
     */
    public function uploadFacilityLogo(Request $request): RedirectResponse
    {
        $user = $request->user();
        $facilityId = (int) $request->input('facility_id');
        $facility = Facility::findOrFail($facilityId);

        $resolver = new ScopeResolver();
        if (!$resolver->canManageFacility($user, $facility->id)) {
            abort(403, 'غير مصرح لك بتعديل شعار هذه المنشأة.');
        }

        $request->validate([
            'logo' => ['required', 'image', 'mimes:jpeg,png,jpg,webp,svg', 'max:4096'],
        ], [
            'logo.required' => 'يرجى اختيار ملف الشعار.',
            'logo.image' => 'يجب أن يكون الملف صورة صحيحة.',
            'logo.mimes' => 'صيغ الشعار المسموحة هي: jpeg, png, jpg, webp, svg.',
            'logo.max' => 'الحد الأقصى لحجم ملف الشعار هو 4 ميجابايت.',
        ]);

        if ($facility->logo_url && str_starts_with($facility->logo_url, '/storage/facilities/')) {
            $oldPath = str_replace('/storage/', '', $facility->logo_url);
            Storage::disk('public')->delete($oldPath);
        }

        $path = $this->processAndStoreImage($request->file('logo'), 'facilities', 400);
        $facility->logo_url = '/storage/' . $path;
        $facility->save();

        return to_route('profile.edit', ['facility_id' => $facility->id, 'tab' => 'facility'])
            ->with('success', 'تم رفع وتحديث شعار المنشأة بنجاح');
    }

    /**
     * Delete facility logo and revert to default icon.
     */
    public function deleteFacilityLogo(Request $request): RedirectResponse
    {
        $user = $request->user();
        $facilityId = (int) $request->input('facility_id');
        $facility = Facility::findOrFail($facilityId);

        $resolver = new ScopeResolver();
        if (!$resolver->canManageFacility($user, $facility->id)) {
            abort(403, 'غير مصرح لك بتعديل شعار هذه المنشأة.');
        }

        if ($facility->logo_url && str_starts_with($facility->logo_url, '/storage/facilities/')) {
            $oldPath = str_replace('/storage/', '', $facility->logo_url);
            Storage::disk('public')->delete($oldPath);
        }

        $facility->logo_url = null;
        $facility->save();

        return to_route('profile.edit', ['facility_id' => $facility->id, 'tab' => 'facility'])
            ->with('success', 'تمت إزالة شعار المنشأة واستعادة الرمز الافتراضي بنجاح');
    }

    /**
     * Resize, compress to WebP, and store image on public disk.
     */
    private function processAndStoreImage($uploadedFile, string $folder, int $maxDimension = 400): string
    {
        $extension = strtolower($uploadedFile->getClientOriginalExtension());

        // Keep SVGs as vector without rasterization
        if ($extension === 'svg') {
            return $uploadedFile->store($folder, 'public');
        }

        if (extension_loaded('gd') && function_exists('imagewebp')) {
            try {
                $imageContent = file_get_contents($uploadedFile->getRealPath());
                $srcImage = @imagecreatefromstring($imageContent);

                if ($srcImage !== false) {
                    $origWidth = imagesx($srcImage);
                    $origHeight = imagesy($srcImage);

                    // Compute scaled dimensions preserving aspect ratio
                    $scale = min(1, $maxDimension / max($origWidth, $origHeight));
                    $targetWidth = max(1, (int) round($origWidth * $scale));
                    $targetHeight = max(1, (int) round($origHeight * $scale));

                    $dstImage = imagecreatetruecolor($targetWidth, $targetHeight);
                    imagealphablending($dstImage, false);
                    imagesavealpha($dstImage, true);
                    $transparent = imagecolorallocatealpha($dstImage, 0, 0, 0, 127);
                    imagefilledrectangle($dstImage, 0, 0, $targetWidth, $targetHeight, $transparent);

                    imagecopyresampled($dstImage, $srcImage, 0, 0, 0, 0, $targetWidth, $targetHeight, $origWidth, $origHeight);

                    $fileName = $folder . '/' . Str::random(40) . '.webp';
                    $tempPath = tempnam(sys_get_temp_dir(), 'img_opt_');
                    imagewebp($dstImage, $tempPath, 85);

                    Storage::disk('public')->put($fileName, file_get_contents($tempPath));
                    @unlink($tempPath);

                    imagedestroy($srcImage);
                    imagedestroy($dstImage);

                    return $fileName;
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Image optimization fallback: ' . $e->getMessage());
            }
        }

        return $uploadedFile->store($folder, 'public');
    }
}

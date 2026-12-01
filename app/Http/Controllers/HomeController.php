<?php

namespace App\Http\Controllers;

use App\Models\Clinic;
use App\Models\DoctorProfile;
use App\Models\Facility;
use App\Models\Specialty;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request): Response
    {
        $specialties = Cache::remember('home_specialties', 3600, function () {
            return Specialty::withCount('doctorProfiles')->get();
        });

        $clinics = Cache::remember('home_clinics', 3600, function () {
            return Clinic::where('is_active', true)->get();
        });

        $query = DoctorProfile::with(['user', 'specialty', 'clinic', 'activeServices']);

        if ($request->filled('specialty_id')) {
            $query->where('specialty_id', $request->specialty_id);
        }

        if ($request->filled('city')) {
            $query->whereHas('clinic', function ($q) use ($request) {
                $q->where('city', $request->city);
            });
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->whereHas('user', function ($uq) use ($search) {
                    $uq->where('name', 'like', "%{$search}%");
                })->orWhere('title_ar', 'like', "%{$search}%")
                  ->orWhere('subspecialty', 'like', "%{$search}%")
                  ->orWhereHas('activeServices', function ($sq) use ($search) {
                      $sq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->boolean('insurance_only')) {
            $query->where('accepts_insurance', true);
        }

        $doctors = $query->orderByDesc('rating')->take(6)->get();

        return Inertia::render('home', [
            'specialties' => $specialties,
            'clinics' => $clinics,
            'doctors' => $doctors,
            'filters' => [
                'specialty_id' => $request->specialty_id,
                'city' => $request->city,
                'search' => $request->search,
                'insurance_only' => $request->boolean('insurance_only'),
            ],
            'stats' => Cache::remember('home_stats_metrics', 1800, function () {
                $totalDoctors = DoctorProfile::count();
                $totalClinics = Clinic::where('is_active', true)->count();
                $avgRating = $totalDoctors > 0 ? DoctorProfile::avg('rating') : null;
                $avgWait = $totalDoctors > 0 ? DoctorProfile::avg('waiting_time_minutes') : null;

                return [
                    'totalDoctors' => $totalDoctors,
                    'totalClinics' => $totalClinics,
                    'satisfactionRate' => $avgRating !== null ? number_format($avgRating * 20, 1) . '%' : '98.5%',
                    'avgWaitMinutes' => $avgWait !== null ? (int) round($avgWait) . ' دقيقة' : '15 دقيقة',
                ];
            }),
        ]);
    }

    public function specialties(): Response
    {
        $data = Cache::remember('public_specialties_page_data', 3600, function () {
            $facilityCountsBySpecialty = DoctorProfile::selectRaw('specialty_id, COUNT(DISTINCT clinic_id) as facilities_count')
                ->whereNotNull('clinic_id')
                ->groupBy('specialty_id')
                ->pluck('facilities_count', 'specialty_id');

            $specialties = Specialty::withCount('doctorProfiles')->get()->map(function ($spec) use ($facilityCountsBySpecialty) {
                $facilitiesCount = (int) ($facilityCountsBySpecialty[$spec->id] ?? 0);

                return [
                    'id' => $spec->id,
                    'name_ar' => $spec->name_ar,
                    'name_en' => $spec->name_en,
                    'icon_slug' => $spec->icon_slug,
                    'badge_text' => $spec->badge_text,
                    'description' => $spec->description,
                    'doctors_count' => (int) $spec->doctor_profiles_count,
                    'facilities_count' => $facilitiesCount,
                ];
            });

            return [
                'specialties' => $specialties,
                'totalDoctors' => DoctorProfile::count(),
                'totalFacilities' => Facility::where('is_active', true)->count(),
            ];
        });

        return Inertia::render('specialties', $data);
    }

    public function doctors(Request $request): Response
    {
        $specialties = Cache::remember('public_doctors_specialties', 3600, fn () => Specialty::all());
        $cities = Cache::remember('public_doctors_cities', 3600, fn () => Facility::where('is_active', true)->pluck('city')->unique()->values());

        $query = DoctorProfile::with(['user', 'specialty', 'clinic', 'activeServices']);

        if ($request->filled('specialty_id')) {
            $query->where('specialty_id', $request->specialty_id);
        }

        if ($request->filled('city')) {
            $query->whereHas('clinic', function ($q) use ($request) {
                $q->where('city', $request->city);
            });
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->whereHas('user', function ($uq) use ($search) {
                    $uq->where('name', 'like', "%{$search}%");
                })->orWhere('title_ar', 'like', "%{$search}%")
                  ->orWhere('subspecialty', 'like', "%{$search}%")
                  ->orWhereHas('activeServices', function ($sq) use ($search) {
                      $sq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->boolean('insurance_only')) {
            $query->where('accepts_insurance', true);
        }

        $totalCount = $query->count();
        $doctors = $query->orderByDesc('rating')->take(100)->get();

        return Inertia::render('doctors', [
            'doctors' => $doctors,
            'specialties' => $specialties,
            'cities' => $cities,
            'filters' => [
                'specialty_id' => $request->specialty_id,
                'city' => $request->city,
                'search' => $request->search,
                'insurance_only' => $request->boolean('insurance_only'),
            ],
            'totalDoctors' => $totalCount,
        ]);
    }

    public function about(): Response
    {
        return Inertia::render('about', [
            'stats' => [
                'totalDoctors' => DoctorProfile::count(),
                'totalClinics' => Clinic::where('is_active', true)->count(),
                'totalFacilities' => Facility::where('is_active', true)->count(),
                'specialtiesCount' => Specialty::count(),
                'satisfactionRate' => '98.5%',
            ],
        ]);
    }
}

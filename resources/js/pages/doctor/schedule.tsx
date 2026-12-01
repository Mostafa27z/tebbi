import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { DoctorDashboardLayout } from '@/layouts/doctor-dashboard-layout';
import { AvailabilityDialog } from '@/components/doctor/availability-dialog';
import { SlotCapacityCard } from '@/components/doctor/slot-capacity-card';
import { WeeklyScheduleManager, type DoctorScheduleShift } from '@/components/doctor/schedule';
import {
    Clock,
    Building2,
    ToggleLeft,
    ToggleRight,
    MapPin,
} from 'lucide-react';

interface DoctorScheduleProps {
    doctor: {
        id: number;
        title_ar: string;
        is_available_today: boolean;
        consultation_fee: number;
        waiting_time_minutes: number;
        slot_auto_confirm_limit?: number;
        slot_waitlist_limit?: number;
        user: {
            name: string;
            email: string;
            avatar: string;
        };
        specialty: {
            name_ar: string;
        };
        clinic: {
            name: string;
            district: string;
        };
        doctor_facilities?: any[];
    };
    schedules: DoctorScheduleShift[];
    stats: {
        totalPatients: number;
        waitingCount: number;
        inConsultationCount: number;
        completedCount: number;
        notArrivedCount: number;
        insuranceCount: number;
        currentTicketNum: number | null;
        servicesCount?: number;
    };
}

export default function DoctorSchedule({
    doctor,
    schedules = [],
    stats,
}: DoctorScheduleProps) {
    const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false);

    return (
        <DoctorDashboardLayout
            doctor={doctor}
            counts={{
                waiting: stats?.waitingCount,
                inConsultation: stats?.inConsultationCount,
                completed: stats?.completedCount,
                services: stats?.servicesCount,
            }}
            onToggleAvailability={() => setAvailabilityModalOpen(true)}
        >
            <Head title={`جدول وتواجد الطبيب - د. ${doctor.user.name}`} />

            <div className="space-y-5 sm:space-y-6 font-['Tajawal']" dir="rtl">
                {/* 1. Compact Header & Live Clinic Availability Toggle */}
                <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                                <Clock className="w-6 h-6 sm:w-7 sm:h-7" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-base sm:text-xl font-black text-slate-900 font-['Cairo'] leading-snug">
                                    جدول التواجد ومواعيد استقبال العيادة
                                </h1>
                                <p className="text-[11.5px] sm:text-xs text-slate-500 mt-0.5 leading-relaxed">
                                    تحديد أوقات العمل الأسبوعية، سعة المواعيد، وحالة جاهزية العيادة لاستقبال المرضى
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setAvailabilityModalOpen(true)}
                            className={`w-full lg:w-auto flex items-center justify-between lg:justify-start gap-3 px-4 sm:px-5 py-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer shadow-2xs shrink-0 ${
                                doctor.is_available_today
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                {doctor.is_available_today ? (
                                    <ToggleRight className="w-6 h-6 text-emerald-600 shrink-0" />
                                ) : (
                                    <ToggleLeft className="w-6 h-6 text-amber-600 shrink-0" />
                                )}
                                <div className="text-right">
                                    <span className="block font-black">
                                        {doctor.is_available_today
                                            ? 'العيادة متاحة وتستقبل الحالات'
                                            : 'العيادة معلّقة مؤقتاً لليوم'}
                                    </span>
                                    <span
                                        className={`text-[10.5px] font-normal ${
                                            doctor.is_available_today ? 'text-emerald-700' : 'text-amber-700'
                                        }`}
                                    >
                                        {doctor.is_available_today
                                            ? 'انقر لتغيير الحالة أو التعليق'
                                            : 'انقر لتفعيل استقبال المرضى'}
                                    </span>
                                </div>
                            </div>
                        </button>
                    </div>
                </div>

                {/* 2. Primary Workspace: Weekly Schedule Manager (8 cols) + Clinic Info (4 cols) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    <div className="xl:col-span-8">
                        <WeeklyScheduleManager
                            schedules={schedules}
                            defaultSlotDuration={doctor.waiting_time_minutes || 20}
                        />
                    </div>

                    <div className="xl:col-span-4 space-y-5">
                        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs">
                            <h3 className="font-black text-sm text-slate-900 font-['Cairo'] flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                                <span className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                    <Building2 className="w-4 h-4" />
                                </span>
                                <span>بيانات المنشأة والتخصص</span>
                            </h3>

                            <div className="space-y-3 text-xs">
                                <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100">
                                    <span className="text-slate-500 shrink-0">المنشأة الرئيسية:</span>
                                    <span className="font-bold text-slate-900 text-left truncate">
                                        {doctor.clinic?.name || 'العيادة الطبية'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100">
                                    <span className="text-slate-500 shrink-0">التخصص الطبي:</span>
                                    <span className="font-bold text-[#005ab5] text-left truncate">
                                        {doctor.specialty?.name_ar || 'استشاري'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100">
                                    <span className="text-slate-500 shrink-0">سعر الكشف الأساسي:</span>
                                    <span className="font-black text-slate-900 font-mono">
                                        {doctor.consultation_fee || 250} ر.س
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 py-1.5">
                                    <span className="text-slate-500 shrink-0">مدة الكشف الافتراضية:</span>
                                    <span className="font-bold text-slate-700">
                                        {doctor.waiting_time_minutes || 20} دقيقة
                                    </span>
                                </div>
                            </div>

                            <Link
                                href="/doctor/services"
                                className="mt-4 w-full py-2.5 px-4 rounded-2xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/80 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                            >
                                <span>إدارة أنواع الكشوفات والأسعار</span>
                            </Link>
                        </div>

                        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs">
                            <h3 className="font-black text-sm text-slate-900 font-['Cairo'] flex items-center gap-2 mb-3">
                                <span className="w-7 h-7 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                                    <MapPin className="w-4 h-4" />
                                </span>
                                <span>الفرع الطبي المعتمد</span>
                            </h3>

                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                    <span className="font-bold text-slate-900 block truncate">
                                        {doctor.clinic?.name || 'العيادة الطبية'}
                                    </span>
                                    <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                                        {doctor.clinic?.district || 'الفرع الرئيسي'}
                                    </span>
                                </div>
                                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#005ab5] border border-blue-100 font-bold text-[10.5px] whitespace-nowrap shrink-0">
                                    الفرع المباشر
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Advanced Slot Capacity & Auto-Confirm Controls */}
                <SlotCapacityCard
                    autoConfirmLimit={doctor.slot_auto_confirm_limit ?? 1}
                    waitlistLimit={doctor.slot_waitlist_limit ?? 1}
                />
            </div>

            {/* Availability Dialog */}
            <AvailabilityDialog
                isOpen={availabilityModalOpen}
                onClose={() => setAvailabilityModalOpen(false)}
                isAvailable={doctor.is_available_today}
            />
        </DoctorDashboardLayout>
    );
}


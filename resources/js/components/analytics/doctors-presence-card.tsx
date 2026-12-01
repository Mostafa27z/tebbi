import React, { useState } from 'react';
import { Users, CheckCircle2, Clock, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DoctorPerformanceRow } from './types';

interface DoctorsPresenceCardProps {
    doctors: DoctorPerformanceRow[];
    availableNow: number;
    totalDoctors: number;
}

const getDoctorInitials = (name: string): string => {
    const cleaned = name
        .replace(/^د\.?\s*/u, '')
        .replace(/^الدكتور\s*/u, '')
        .replace(/^الدكتورة\s*/u, '')
        .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`;
    }
    return cleaned.slice(0, 2) || 'ط';
};

const DoctorAvatar: React.FC<{ name: string; avatar?: string | null; available: boolean }> = React.memo(
    ({ name, avatar, available }) => {
        const [imgFailed, setImgFailed] = useState(false);
        const showImage = Boolean(avatar) && !imgFailed;

        return (
            <div className="relative shrink-0">
                {showImage ? (
                    <img
                        src={avatar!}
                        alt={name}
                        onError={() => setImgFailed(true)}
                        className="w-11 h-11 rounded-2xl object-cover ring-1 ring-slate-200 bg-slate-100"
                    />
                ) : (
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-[#005ab5] ring-1 ring-blue-200/70 font-black text-sm flex items-center justify-center font-['Cairo'] select-none">
                        {getDoctorInitials(name)}
                    </div>
                )}
                <span
                    className={cn(
                        'absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full border-2 border-white',
                        available ? 'bg-emerald-500' : 'bg-slate-400'
                    )}
                    title={available ? 'متاح بالعيادة الآن' : 'غير متاح حالياً'}
                />
            </div>
        );
    }
);
DoctorAvatar.displayName = 'DoctorAvatar';

export const DoctorsPresenceCard: React.FC<DoctorsPresenceCardProps> = React.memo(({
    doctors,
    availableNow,
    totalDoctors,
}) => {
    return (
        <div className="h-full p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
                <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo'] flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#005ab5] flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4" />
                        </span>
                        <span>أداء وتواجد أطباء المنشأة</span>
                    </h3>
                    <p className="text-[11.5px] sm:text-xs text-slate-500 mt-1">
                        حالة تواجد الأطباء بالعيادات الآن ونسب إنجاز الكشوفات لكل طبيب
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>متاح الآن: {availableNow}</span>
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        الإجمالي: {totalDoctors}
                    </span>
                </div>
            </div>

            {doctors.length === 0 ? (
                <div className="flex-1 py-10 flex items-center justify-center text-xs font-bold text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    لا يوجد أطباء مرتبطون بهذه المنشأة حالياً
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {doctors.map((doc) => {
                        const completionPct =
                            doc.total_appointments > 0
                                ? Math.round((doc.completed_count / doc.total_appointments) * 100)
                                : 0;

                        return (
                            <div
                                key={doc.id}
                                className="p-4 rounded-2xl bg-slate-50/75 border border-slate-200/80 hover:border-blue-200 hover:bg-white transition-all flex flex-col justify-between gap-3.5"
                            >
                                {/* Doctor Identity & Live Status */}
                                <div className="flex items-start justify-between gap-2.5">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <DoctorAvatar
                                            name={doc.name}
                                            avatar={doc.avatar}
                                            available={doc.is_available_today}
                                        />
                                        <div className="min-w-0">
                                            <span className="font-black text-xs sm:text-sm text-slate-900 font-['Cairo'] block truncate">
                                                {doc.name}
                                            </span>
                                            <span className="text-[11px] text-slate-500 font-medium block truncate mt-0.5">
                                                {doc.specialty}
                                            </span>
                                        </div>
                                    </div>

                                    <span
                                        className={cn(
                                            'px-2.5 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 border',
                                            doc.is_available_today
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-slate-100 text-slate-500 border-slate-200'
                                        )}
                                    >
                                        {doc.is_available_today ? 'متاح بالعيادة' : 'غير متاح'}
                                    </span>
                                </div>

                                {/* Completion Progress Bar */}
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between text-[11px]">
                                        <span className="font-bold text-slate-500">نسبة إنجاز الكشوفات</span>
                                        <span className="font-mono font-black text-emerald-700">
                                            {completionPct}%
                                        </span>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                            style={{
                                                width: `${Math.min(100, Math.max(completionPct > 0 ? 4 : 0, completionPct))}%`,
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* 3-Column Metrics */}
                                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/70 text-center">
                                    <div className="bg-white rounded-xl py-2 px-1.5 border border-slate-100 shadow-2xs">
                                        <span className="block text-[10px] text-slate-400 font-bold mb-0.5">
                                            إجمالي
                                        </span>
                                        <span className="font-mono font-black text-sm text-[#005ab5]">
                                            {doc.total_appointments}
                                        </span>
                                    </div>
                                    <div className="bg-white rounded-xl py-2 px-1.5 border border-slate-100 shadow-2xs">
                                        <span className="text-[10px] text-emerald-600 font-bold flex items-center justify-center gap-0.5 mb-0.5">
                                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                            <span>مكتمل</span>
                                        </span>
                                        <span className="font-mono font-black text-sm text-emerald-700">
                                            {doc.completed_count}
                                        </span>
                                    </div>
                                    <div className="bg-white rounded-xl py-2 px-1.5 border border-slate-100 shadow-2xs">
                                        <span className="text-[10px] text-amber-600 font-bold flex items-center justify-center gap-0.5 mb-0.5">
                                            {doc.active_now > 0 ? (
                                                <>
                                                    <Clock className="w-2.5 h-2.5 shrink-0" />
                                                    <span>بالعيادة</span>
                                                </>
                                            ) : (
                                                <>
                                                    <UserX className="w-2.5 h-2.5 shrink-0" />
                                                    <span>غائب</span>
                                                </>
                                            )}
                                        </span>
                                        <span className="font-mono font-black text-sm text-amber-700">
                                            {doc.active_now > 0 ? doc.active_now : doc.no_show_count}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
});
DoctorsPresenceCard.displayName = 'DoctorsPresenceCard';

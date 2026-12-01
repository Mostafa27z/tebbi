import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    User,
    Phone,
    Settings,
    CalendarPlus,
    CalendarCheck2,
    FileText,
    Star,
    CalendarClock,
} from 'lucide-react';
import { getNameInitials } from './helpers';

interface PatientWelcomeBannerProps {
    patient: {
        id: number;
        name: string;
        email: string;
        phone?: string;
        national_id?: string;
        avatar?: string | null;
    };
    stats?: {
        upcomingCount: number;
        completedCount: number;
        prescriptionsCount: number;
        reviewsCount: number;
    };
}

export const PatientWelcomeBanner: React.FC<PatientWelcomeBannerProps> = React.memo(({
    patient,
    stats,
}) => {
    const [avatarFailed, setAvatarFailed] = useState(false);
    const showAvatar = Boolean(patient.avatar) && !avatarFailed;

    return (
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
            {/* Top Identity & Actions Row */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                    <Link
                        href="/settings/profile"
                        className="relative shrink-0 group"
                        title="تعديل الصورة الشخصية وإعدادات الحساب"
                    >
                        {showAvatar ? (
                            <img
                                src={patient.avatar!}
                                alt={patient.name}
                                onError={() => setAvatarFailed(true)}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover ring-2 ring-slate-100 bg-slate-100 group-hover:opacity-90 transition-opacity"
                            />
                        ) : (
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#005ab5] to-blue-600 flex items-center justify-center text-white font-black text-lg font-['Cairo'] shadow-xs">
                                {getNameInitials(patient.name)}
                            </div>
                        )}
                        <span
                            className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white"
                            title="حساب نشط"
                        />
                    </Link>

                    <div className="min-w-0">
                        <h1 className="text-lg sm:text-2xl font-black text-slate-900 font-['Cairo'] truncate leading-snug">
                            أهلاً، {patient.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium mt-1">
                            {patient.national_id && (
                                <span className="inline-flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>الهوية:</span>
                                    <strong className="text-slate-700 font-mono">
                                        {patient.national_id}
                                    </strong>
                                </span>
                            )}
                            {patient.phone && (
                                <span className="inline-flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span dir="ltr" className="text-slate-700 font-mono font-semibold">
                                        {patient.phone}
                                    </span>
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Clean Action Buttons */}
                <div className="flex items-center gap-2.5 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <Link
                        href="/settings/profile"
                        className="flex-1 md:flex-initial justify-center px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                        <Settings className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>إعدادات الحساب</span>
                    </Link>

                    <Link
                        href="/doctors"
                        className="flex-1 md:flex-initial justify-center px-5 py-2.5 rounded-xl bg-[#005ab5] hover:bg-[#00458e] text-white text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap font-['Cairo']"
                    >
                        <CalendarPlus className="w-4 h-4 shrink-0" />
                        <span>حجز موعد جديد</span>
                    </Link>
                </div>
            </div>

            {/* Compact 4-Metric Patient Summary Strip */}
            {stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pt-4 border-t border-slate-100">
                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#005ab5] flex items-center justify-center shrink-0">
                            <CalendarClock className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                المواعيد القادمة
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] leading-tight">
                                {stats.upcomingCount}
                            </span>
                        </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <CalendarCheck2 className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                الكشوفات المكتملة
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] leading-tight">
                                {stats.completedCount}
                            </span>
                        </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <FileText className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                الروشتات المعتمدة
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] leading-tight">
                                {stats.prescriptionsCount}
                            </span>
                        </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                            <Star className="w-4.5 h-4.5 fill-amber-400" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                تقييماتك للأطباء
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] leading-tight">
                                {stats.reviewsCount}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});
PatientWelcomeBanner.displayName = 'PatientWelcomeBanner';

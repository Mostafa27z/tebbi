import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    Building2,
    CheckCircle2,
    KeyRound,
    ShieldCheck,
    Users,
    ArrowUpLeft,
    UserX,
    Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FacilityPerformanceRow } from './types';

interface FacilitiesPerformanceCardProps {
    facilities: FacilityPerformanceRow[];
    totalFacilities: number;
    activeFacilities: number;
}

const formatCurrency = (val: number): string =>
    `${val.toLocaleString('en-US', { maximumFractionDigits: 0 })} ر.س`;

const FacilityLogoAvatar: React.FC<{ name: string; logoUrl?: string | null; isActive: boolean }> =
    React.memo(({ name, logoUrl, isActive }) => {
        const [failed, setFailed] = useState(false);
        const showImg = Boolean(logoUrl) && !failed;
        const initials = name
            .replace(/^(مستشفى|مجمع|عيادة|مركز)\s+/u, '')
            .trim()
            .slice(0, 2) || 'م';

        return (
            <div className="relative shrink-0">
                {showImg ? (
                    <img
                        src={logoUrl!}
                        alt={name}
                        onError={() => setFailed(true)}
                        className="w-11 h-11 rounded-2xl object-contain bg-white p-1 ring-1 ring-slate-200"
                    />
                ) : (
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-[#005ab5] ring-1 ring-blue-200/70 font-black text-sm flex items-center justify-center font-['Cairo'] select-none">
                        {initials}
                    </div>
                )}
                <span
                    className={cn(
                        'absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full border-2 border-white',
                        isActive ? 'bg-emerald-500' : 'bg-slate-400'
                    )}
                    title={isActive ? 'منشأة نشطة' : 'منشأة موقوفة'}
                />
            </div>
        );
    });
FacilityLogoAvatar.displayName = 'FacilityLogoAvatar';

export const FacilitiesPerformanceCard: React.FC<FacilitiesPerformanceCardProps> = React.memo(({
    facilities,
    totalFacilities,
    activeFacilities,
}) => {
    const [showAll, setShowAll] = useState(false);
    const visibleFacilities = showAll ? facilities : facilities.slice(0, 6);

    return (
        <div className="h-full p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
                <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo'] flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#005ab5] flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4" />
                        </span>
                        <span>أداء المستشفيات والمنشآت الطبية</span>
                    </h3>
                    <p className="text-[11.5px] sm:text-xs text-slate-500 mt-1">
                        إحصائيات الحجوزات الفعلية، نسب الإنجاز، حالة الربط بالـ API، والإيرادات لكل منشأة
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        نشطة: {activeFacilities} / {totalFacilities}
                    </span>
                    <Link
                        href="/admin/clinics"
                        className="px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#005ab5] border border-slate-200 hover:border-blue-200 inline-flex items-center gap-1 transition-colors"
                    >
                        <span>إدارة المنشآت</span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            {facilities.length === 0 ? (
                <div className="flex-1 py-10 flex items-center justify-center text-xs font-bold text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    لا توجد منشآت طبية مسجلة في النظام حتى الآن
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 flex-1">
                        {visibleFacilities.map((fac) => (
                            <div
                                key={fac.id}
                                className="p-4 rounded-2xl bg-slate-50/75 border border-slate-200/80 hover:border-blue-200 hover:bg-white transition-all flex flex-col justify-between gap-3"
                            >
                                {/* Facility Identity & Badges */}
                                <div className="flex items-start justify-between gap-2.5">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <FacilityLogoAvatar
                                            name={fac.name}
                                            logoUrl={fac.logo_url}
                                            isActive={fac.is_active}
                                        />
                                        <div className="min-w-0">
                                            <span className="font-black text-xs sm:text-sm text-slate-900 font-['Cairo'] block truncate">
                                                {fac.name}
                                            </span>
                                            <span className="text-[11px] text-slate-500 font-medium block truncate mt-0.5">
                                                {[fac.city, fac.group_name].filter(Boolean).join(' • ') ||
                                                    (fac.type === 'hospital' ? 'مستشفى' : 'عيادة / مركز طبي')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                        {fac.has_api && (
                                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                                                <KeyRound className="w-2.5 h-2.5" />
                                                <span>API متصل</span>
                                            </span>
                                        )}
                                        {fac.is_verified && (
                                            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-bold inline-flex items-center gap-0.5 whitespace-nowrap">
                                                <ShieldCheck className="w-2.5 h-2.5" />
                                                <span>موثّقة</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Completion Bar */}
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between text-[11px]">
                                        <span className="font-bold text-slate-500 inline-flex items-center gap-1">
                                            <Users className="w-3 h-3 text-purple-500" />
                                            <span>{fac.doctors_count} طبيب</span>
                                        </span>
                                        <span className="font-mono font-black text-emerald-700">
                                            إنجاز {fac.completion_rate}%
                                        </span>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden" dir="rtl">
                                        <div
                                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                            style={{
                                                width: `${Math.min(100, Math.max(fac.completion_rate > 0 ? 4 : 0, fac.completion_rate))}%`,
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Compact 4-Metric Strip */}
                                <div className="grid grid-cols-4 gap-1.5 pt-2.5 border-t border-slate-200/70 text-center">
                                    <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                                        <span className="block text-[9.5px] text-slate-400 font-bold">حجوزات</span>
                                        <span className="font-mono font-black text-xs text-[#005ab5]">
                                            {fac.total_appointments}
                                        </span>
                                    </div>
                                    <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                                        <span className="text-[9.5px] text-emerald-600 font-bold flex items-center justify-center gap-0.5">
                                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                            <span>مكتمل</span>
                                        </span>
                                        <span className="font-mono font-black text-xs text-emerald-700">
                                            {fac.completed_count}
                                        </span>
                                    </div>
                                    <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                                        <span className="text-[9.5px] text-amber-600 font-bold flex items-center justify-center gap-0.5">
                                            <UserX className="w-2.5 h-2.5 shrink-0" />
                                            <span>غائب</span>
                                        </span>
                                        <span className="font-mono font-black text-xs text-amber-700">
                                            {fac.no_show_count}
                                        </span>
                                    </div>
                                    <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                                        <span className="text-[9.5px] text-slate-500 font-bold flex items-center justify-center gap-0.5">
                                            <Wallet className="w-2.5 h-2.5 shrink-0 text-emerald-600" />
                                            <span>قيمة</span>
                                        </span>
                                        <span className="font-mono font-black text-[11px] text-slate-800 truncate block">
                                            {fac.revenue > 0 ? formatCurrency(fac.revenue) : '0'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {facilities.length > 6 && (
                        <div className="mt-4 pt-3 border-t border-slate-100 text-center">
                            <button
                                type="button"
                                onClick={() => setShowAll((prev) => !prev)}
                                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                                {showAll
                                    ? 'عرض أقل'
                                    : `عرض كافة المنشآت (${facilities.length})`}
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
});
FacilitiesPerformanceCard.displayName = 'FacilitiesPerformanceCard';

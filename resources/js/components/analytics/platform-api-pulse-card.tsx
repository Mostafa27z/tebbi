import React from 'react';
import { Link } from '@inertiajs/react';
import {
    KeyRound,
    Activity,
    Zap,
    ArrowUpLeft,
    CalendarCheck2,
    CheckCircle2,
    ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ApiIntegrationSummaryRow, ApiPlatformSummary } from './types';

interface PlatformApiPulseCardProps {
    summary: ApiPlatformSummary;
    integrations: ApiIntegrationSummaryRow[];
}

export const PlatformApiPulseCard: React.FC<PlatformApiPulseCardProps> = React.memo(({
    summary,
    integrations,
}) => {
    return (
        <div className="h-full p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between gap-4">
            <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
                    <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo'] flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                <KeyRound className="w-4 h-4" />
                            </span>
                            <span>بوابات الربط والـ API</span>
                        </h3>
                        <p className="text-[11.5px] sm:text-xs text-slate-500 mt-1">
                            انتشار الربط البرمجي عبر المستشفيات وأداء طلبات الـ API
                        </p>
                    </div>

                    <Link
                        href="/admin/api-integrations"
                        className="px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                        <span>إدارة المفاتيح</span>
                        <ArrowUpLeft className="w-3 h-3" />
                    </Link>
                </div>

                {/* API Adoption Progress Bar */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-l from-indigo-50/80 to-blue-50/50 border border-indigo-100 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-700">المنشآت المربوطة بالـ API</span>
                        <span className="font-mono font-black text-indigo-700">
                            {summary.facilities_with_api_count} / {summary.total_facilities_count} ({summary.api_adoption_rate}%)
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/90 overflow-hidden border border-indigo-100" dir="rtl">
                        <div
                            className="h-full rounded-full bg-gradient-to-l from-indigo-600 to-[#005ab5] transition-all duration-300"
                            style={{
                                width: `${Math.min(100, Math.max(summary.api_adoption_rate > 0 ? 5 : 0, summary.api_adoption_rate))}%`,
                            }}
                        />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold text-slate-600 pt-0.5">
                        <span>مفاتيح Live: <strong className="font-mono text-emerald-700">{summary.live_credentials}</strong></span>
                        <span>مفاتيح Sandbox: <strong className="font-mono text-amber-700">{summary.sandbox_credentials}</strong></span>
                        <span>ملغاة: <strong className="font-mono text-slate-500">{summary.revoked_credentials}</strong></span>
                    </div>
                </div>

                {/* 4 Compact API Telemetry Metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70">
                        <span className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1">
                            <KeyRound className="w-3 h-3 text-indigo-500" />
                            <span>مفاتيح نشطة</span>
                        </span>
                        <span className="text-lg font-black text-slate-900 font-['Cairo'] block mt-0.5">
                            {summary.active_credentials}
                            <span className="text-[11px] font-bold text-slate-400 mr-1">
                                / {summary.total_credentials}
                            </span>
                        </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70">
                        <span className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1">
                            <Activity className="w-3 h-3 text-[#005ab5]" />
                            <span>إجمالي الطلبات</span>
                        </span>
                        <span className="text-lg font-black text-[#005ab5] font-mono block mt-0.5">
                            {summary.total_api_requests.toLocaleString('en-US')}
                        </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70">
                        <span className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1">
                            <CalendarCheck2 className="w-3 h-3 text-emerald-600" />
                            <span>حجوزات عبر API</span>
                        </span>
                        <span className="text-lg font-black text-emerald-700 font-mono block mt-0.5">
                            {summary.api_booked_appointments_count}
                        </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70">
                        <span className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1">
                            <Zap className="w-3 h-3 text-amber-500" />
                            <span>الاستجابة / النجاح</span>
                        </span>
                        <span className="text-sm font-black text-slate-900 font-mono block mt-1">
                            {summary.avg_latency_ms > 0 ? `${summary.avg_latency_ms}ms` : '—'}
                            <span className="text-emerald-600 mr-1.5 text-xs">
                                {summary.total_api_requests > 0 ? `${summary.api_success_rate}%` : ''}
                            </span>
                        </span>
                    </div>
                </div>

                {/* Recent Active Integrations List */}
                <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-black text-slate-600 font-['Cairo'] block">
                        أحدث بوابات الربط المسجلة
                    </span>

                    {integrations.length === 0 ? (
                        <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
                            لا توجد مفاتيح API صادرة حتى الآن
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-[210px] overflow-y-auto pl-0.5">
                            {integrations.slice(0, 5).map((item) => {
                                const isActive = item.status === 'active';
                                return (
                                    <div
                                        key={item.id}
                                        className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                {isActive ? (
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                ) : (
                                                    <ShieldAlert className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                                )}
                                                <span className="font-bold text-slate-800 truncate">
                                                    {item.integration_name}
                                                </span>
                                            </div>
                                            <span className="text-[10.5px] text-slate-500 block truncate mt-0.5">
                                                {item.owner_name}
                                            </span>
                                        </div>

                                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                                            <span
                                                className={cn(
                                                    'px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold uppercase',
                                                    item.environment === 'live'
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                )}
                                            >
                                                {item.environment}
                                            </span>
                                            <span className="text-[10px] font-mono font-bold text-slate-500">
                                                {item.requests_count} طلب
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
});
PlatformApiPulseCard.displayName = 'PlatformApiPulseCard';

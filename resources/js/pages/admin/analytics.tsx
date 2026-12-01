import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Head } from '@inertiajs/react';
import {
    CalendarCheck2,
    CheckCircle2,
    Building2,
    Users,
    KeyRound,
    UserX,
    Wallet,
    ShieldCheck,
    Stethoscope,
    Layers,
    FileText,
    Activity,
} from 'lucide-react';
import { AdminDashboardLayout } from '@/layouts/admin-dashboard-layout';
import { MetricCard } from '@/components/common/metric-card';
import {
    OverviewRangeBar,
    DailyTrendChart,
    StatusDonutChart,
    RankedBreakdownCard,
    FacilitiesPerformanceCard,
    PlatformApiPulseCard,
    type OverviewRange,
    type RankedBarItem,
    type SuperAdminOverviewPayload,
} from '@/components/analytics';

interface AdminAnalyticsPageProps {
    overview: SuperAdminOverviewPayload;
}

const formatCurrency = (val: number): string =>
    `${val.toLocaleString('en-US', { maximumFractionDigits: 0 })} ر.س`;

export default function AnalyticsPage({ overview: initialOverview }: AdminAnalyticsPageProps) {
    const [overview, setOverview] = useState<SuperAdminOverviewPayload>(initialOverview);
    const [range, setRange] = useState<OverviewRange>(initialOverview.range || 'all');
    const [loading, setLoading] = useState(false);

    const abortRef = useRef<AbortController | null>(null);
    const seqRef = useRef(0);

    useEffect(() => {
        setOverview(initialOverview);
        setRange(initialOverview.range || 'all');
    }, [initialOverview]);

    useEffect(() => {
        return () => abortRef.current?.abort();
    }, []);

    const fetchOverview = useCallback(async (targetRange: OverviewRange) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setLoading(true);
        try {
            const params = new URLSearchParams({ range: targetRange });
            const res = await fetch(`/api/admin/analytics?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) return;
            const data: SuperAdminOverviewPayload = await res.json();
            if (seq === seqRef.current) {
                setOverview(data);
            }
        } catch {
            // ignore aborts / network transients
        } finally {
            if (seq === seqRef.current) {
                setLoading(false);
            }
        }
    }, []);

    const handleRangeChange = useCallback(
        (nextRange: OverviewRange) => {
            setRange(nextRange);
            void fetchOverview(nextRange);
        },
        [fetchOverview]
    );

    const handleRefresh = useCallback(() => {
        void fetchOverview(range);
    }, [fetchOverview, range]);

    const s = overview.summary;
    const api = overview.api_summary;

    const specialtyItems: RankedBarItem[] = useMemo(
        () =>
            overview.specialties_breakdown.map((spec) => ({
                key: spec.id,
                label: spec.name,
                sublabel: `${spec.doctors_count} طبيب معتمد بالمنصة`,
                valueText: `${spec.appointments_count} موعد (${spec.share_percentage}%)`,
                percentage: spec.share_percentage,
                color: '#005ab5',
            })),
        [overview.specialties_breakdown]
    );

    const groupItems: RankedBarItem[] = useMemo(
        () =>
            overview.groups_breakdown.map((grp) => ({
                key: grp.id,
                label: grp.name,
                sublabel: `${grp.facilities_count} منشأة • ${grp.doctors_count} طبيب • مكتمل ${grp.completed_count}`,
                valueText: `${grp.appointments_count} موعد (${grp.share_percentage}%)`,
                percentage: grp.share_percentage,
                color: '#0d9488',
            })),
        [overview.groups_breakdown]
    );

    return (
        <AdminDashboardLayout activeTab="analytics">
            <Head title="تحليلات النمو والأداء - الإدارة العليا" />

            <div className="space-y-5 sm:space-y-6">
                {/* 1. Header & Time Range Control */}
                <OverviewRangeBar
                    title="تحليلات النمو والأداء الشامل للمنصة"
                    subtitle="رؤية تنفيذية حية لكافة المستشفيات والعيادات، المواعيد، الإيرادات، الأطباء، وحالة الربط البرمجي (API)."
                    badge="الإدارة العليا"
                    range={range}
                    onRangeChange={handleRangeChange}
                    onRefresh={handleRefresh}
                    loading={loading}
                    generatedAt={overview.generated_at}
                />

                {/* 2. Primary Platform KPIs (2-col mobile, 4-col desktop) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <MetricCard
                        title="إجمالي الحجوزات"
                        value={s.total_appointments}
                        subtitle={`اليوم: ${s.today_total} • نشطة/قادمة: ${s.active_upcoming_count}`}
                        icon={<CalendarCheck2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#005ab5]" />}
                        iconBg="bg-blue-50"
                    />
                    <MetricCard
                        title="الكشوفات المكتملة"
                        value={s.completed_count}
                        subtitle={`نسبة الإنجاز: ${s.completion_rate}% • روشتات: ${s.prescriptions_count}`}
                        icon={<CheckCircle2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-emerald-600" />}
                        iconBg="bg-emerald-50"
                    />
                    <MetricCard
                        title="المنشآت والمجمعات"
                        value={`${s.active_facilities} / ${s.total_facilities}`}
                        subtitle={`موثّقة: ${s.verified_facilities} • مجمعات: ${s.total_groups}`}
                        icon={<Building2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-teal-600" />}
                        iconBg="bg-teal-50"
                    />
                    <MetricCard
                        title="الأطباء والمرضى"
                        value={`${s.available_doctors_now} / ${s.total_doctors}`}
                        subtitle={`مرضى مسجلون: ${s.total_patients} • بانتظار اعتماد: ${s.pending_doctors}`}
                        icon={<Users className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-purple-600" />}
                        iconBg="bg-purple-50"
                    />
                </div>

                {/* 3. Secondary Operational, API & Compliance Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-50/55 border border-indigo-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                            <KeyRound className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                منشآت لديها API
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                {api.facilities_with_api_count} / {api.total_facilities_count}
                            </span>
                            <span className="text-[10px] text-indigo-700 font-bold block truncate">
                                {api.active_credentials} مفتاح نشط • {api.total_api_requests} طلب
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/55 border border-amber-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
                            <UserX className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                الغياب والإلغاء
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                {s.no_show_count}
                            </span>
                            <span className="text-[10px] text-amber-700 font-bold block truncate">
                                غياب {s.no_show_rate}% • ملغية: {s.cancelled_count}
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/55 border border-emerald-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                            <Wallet className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                قيمة الكشوفات المكتملة
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight truncate">
                                {formatCurrency(s.completed_revenue)}
                            </span>
                            <span className="text-[10px] text-emerald-700 font-bold block truncate">
                                المحصل: {formatCurrency(s.paid_revenue)}
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-2xl bg-cyan-50/55 border border-cyan-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-cyan-700 border border-cyan-100 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                التوثيق والانتظار
                            </span>
                            <span className="text-base sm:text-lg font-black text-slate-900 font-['Cairo'] block leading-tight truncate">
                                {s.compliance_rate}
                            </span>
                            <span className="text-[10px] text-cyan-800 font-bold block truncate">
                                متوسط الانتظار: {s.avg_waiting_time}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Live Pulse Mini-Bar (Lobby Now + Staff + Prescriptions) */}
                <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                            <Activity className="w-4 h-4 text-cyan-600" />
                            <span>الانتظار الآن: <strong className="font-mono text-slate-900">{s.waiting_now_count}</strong></span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>قيد الكشف الآن: <strong className="font-mono text-emerald-700">{s.in_consultation_now_count}</strong></span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                            <FileText className="w-3.5 h-3.5 text-purple-600" />
                            <span>الوصفات الصادرة: <strong className="font-mono text-slate-900">{s.prescriptions_count}</strong></span>
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-bold text-slate-500">
                        <span>المشرفون: <strong className="text-slate-800 font-mono">{s.total_managers}</strong></span>
                        <span>•</span>
                        <span>الاستقبال: <strong className="text-slate-800 font-mono">{s.total_receptionists}</strong></span>
                        <span>•</span>
                        <span>الأقسام: <strong className="text-slate-800 font-mono">{s.total_specialties}</strong></span>
                    </div>
                </div>

                {/* 4. Primary Charts Row: Daily Trend (8 cols) + Status Donut (4 cols) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    <div className="xl:col-span-8">
                        <DailyTrendChart
                            title="حركة الحجوزات والكشوفات عبر المنصة"
                            subtitle="مقارنة إجمالي الحجوزات اليومية بالكشوفات المكتملة وحالات عدم الحضور عبر كافة المستشفيات"
                            data={overview.daily_trend}
                            loading={loading}
                        />
                    </div>

                    <div className="xl:col-span-4">
                        <StatusDonutChart
                            title="توزيع حالات الحجوزات"
                            subtitle="النسب الفعلية لحالات كافة مواعيد المنصة"
                            slices={overview.status_breakdown}
                            totalCount={s.total_appointments}
                            completionRate={s.completion_rate}
                            loading={loading}
                        />
                    </div>
                </div>

                {/* 5. Hospitals Performance (8 cols) + API Integrations Pulse (4 cols) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    <div className="xl:col-span-8">
                        <FacilitiesPerformanceCard
                            facilities={overview.facilities_breakdown}
                            totalFacilities={s.total_facilities}
                            activeFacilities={s.active_facilities}
                        />
                    </div>

                    <div className="xl:col-span-4">
                        <PlatformApiPulseCard
                            summary={overview.api_summary}
                            integrations={overview.api_integrations}
                        />
                    </div>
                </div>

                {/* 6. Specialties & Medical Groups Breakdowns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                    <RankedBreakdownCard
                        title="توزيع المواعيد والأطباء حسب الأقسام"
                        subtitle="التخصصات الطبية الأكثر طلباً ونشاطاً على مستوى المنصة"
                        icon={<Stethoscope className="w-4 h-4 text-[#005ab5]" />}
                        items={specialtyItems}
                        accentColor="#005ab5"
                    />

                    <RankedBreakdownCard
                        title="أداء المجمعات الطبية"
                        subtitle="مقارنة حجم الحجوزات والفروع والأطباء لكل مجموعة طبية"
                        icon={<Layers className="w-4 h-4 text-teal-600" />}
                        items={groupItems}
                        accentColor="#0d9488"
                    />
                </div>
            </div>
        </AdminDashboardLayout>
    );
}

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Head } from '@inertiajs/react';
import {
    CalendarCheck2,
    CheckCircle2,
    UserX,
    FileText,
    Clock,
    Wallet,
    ClipboardList,
    CalendarDays,
    Activity,
} from 'lucide-react';
import { DoctorDashboardLayout } from '@/layouts/doctor-dashboard-layout';
import { MetricCard } from '@/components/common/metric-card';
import {
    OverviewRangeBar,
    DailyTrendChart,
    StatusDonutChart,
    RankedBreakdownCard,
    type DoctorOverviewPayload,
    type OverviewRange,
    type RankedBarItem,
} from '@/components/analytics';

interface DoctorOverviewPageProps {
    doctor: {
        id: number;
        title_ar: string;
        is_available_today: boolean;
        user: { name: string; email: string; avatar?: string };
        specialty: { name_ar: string };
        clinic: { name: string; district: string };
    };
    overview: DoctorOverviewPayload;
}

const formatCurrency = (val: number): string =>
    `${val.toLocaleString('en-US', { maximumFractionDigits: 0 })} ر.س`;

export default function DoctorOverviewPage({
    doctor,
    overview: initialOverview,
}: DoctorOverviewPageProps) {
    const [overview, setOverview] = useState<DoctorOverviewPayload>(initialOverview);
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
            const res = await fetch(`/api/doctor/overview?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) return;
            const data: DoctorOverviewPayload = await res.json();
            if (seq === seqRef.current) {
                setOverview(data);
            }
        } catch {
            // ignore aborts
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

    const serviceItems: RankedBarItem[] = useMemo(
        () =>
            overview.services_breakdown.map((srv, idx) => ({
                key: `${srv.name}-${idx}`,
                label: srv.name,
                sublabel: `مكتمل: ${srv.completed_count} • القيمة: ${formatCurrency(srv.revenue)}`,
                valueText: `${srv.count} حجز (${srv.share_percentage}%)`,
                percentage: srv.share_percentage,
                color: '#005ab5',
            })),
        [overview.services_breakdown]
    );

    const weekdayItems: RankedBarItem[] = useMemo(
        () =>
            overview.weekday_breakdown.map((day) => ({
                key: day.day_of_week,
                label: day.name,
                valueText: `${day.count} موعد (${day.share_percentage}%)`,
                percentage: day.bar_percentage,
                color: '#059669',
            })),
        [overview.weekday_breakdown]
    );

    return (
        <DoctorDashboardLayout
            activeTab="overview"
            doctor={doctor}
            counts={{
                waiting: s.waiting_now_count,
                inConsultation: s.in_consultation_now_count,
                completed: s.completed_count,
                services: s.active_services_count,
            }}
        >
            <Head title={`نظرة عامة وتحليلات الكشوفات - ${doctor.user.name}`} />

            <div className="space-y-5 sm:space-y-6">
                {/* 1. Range Bar & Header */}
                <OverviewRangeBar
                    title="نظرة عامة وتحليلات الكشوفات والأداء"
                    subtitle="متابعة دقيقة لكافة كشوفاتك عبر جميع الأيام، الروشتات الصادرة، نسب الحضور، وأكثر الخدمات طلباً."
                    badge={doctor.specialty?.name_ar || 'عيادة الطبيب'}
                    range={range}
                    onRangeChange={handleRangeChange}
                    onRefresh={handleRefresh}
                    loading={loading}
                    generatedAt={overview.generated_at}
                />

                {/* 2. Primary KPI Row (2-col on mobile, 4-col on desktop) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <MetricCard
                        title="إجمالي المواعيد"
                        value={s.total_appointments}
                        subtitle={`اليوم: ${s.today_total} • قادمة: ${s.active_upcoming_count}`}
                        icon={<CalendarCheck2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#005ab5]" />}
                        iconBg="bg-blue-50"
                    />
                    <MetricCard
                        title="الكشوفات المكتملة"
                        value={s.completed_count}
                        subtitle={`نسبة الإنجاز: ${s.completion_rate}%`}
                        icon={<CheckCircle2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-emerald-600" />}
                        iconBg="bg-emerald-50"
                    />
                    <MetricCard
                        title="لم يحضر (غائب)"
                        value={s.no_show_count}
                        subtitle={`الغياب: ${s.no_show_rate}% • ملغية: ${s.cancelled_count}`}
                        icon={<UserX className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-amber-600" />}
                        iconBg="bg-amber-50"
                    />
                    <MetricCard
                        title="الوصفات الصادرة"
                        value={s.prescriptions_count}
                        subtitle="روشتات معتمدة وموثقة"
                        icon={<FileText className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-purple-600" />}
                        iconBg="bg-purple-50"
                    />
                </div>

                {/* 3. Compact Live & Revenue Operational Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-cyan-50/50 border border-cyan-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-cyan-600 border border-cyan-100 flex items-center justify-center shrink-0">
                            <Activity className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                بالانتظار / داخل العيادة الآن
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                {s.waiting_now_count + s.in_consultation_now_count}
                            </span>
                            <span className="text-[10px] text-cyan-700 font-bold block truncate">
                                انتظار {s.waiting_now_count} • قيد الكشف {s.in_consultation_now_count}
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-2xl bg-teal-50/50 border border-teal-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                            <ClipboardList className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                أنواع الكشوفات المفعلة
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                {s.active_services_count}
                            </span>
                            <span className="text-[10px] text-teal-700 font-bold block truncate">
                                إجراءات وخدمات متاحة للحجز
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 flex items-center gap-3">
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
                                بناءً على الحالات المكتملة فعلياً
                            </span>
                        </div>
                    </div>
                </div>

                {/* 4. Primary Charts Row: Equal-Height Trend (8 cols) + Status Donut (4 cols) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    <div className="xl:col-span-8">
                        <DailyTrendChart
                            title="حركة الكشوفات والمواعيد اليومية"
                            subtitle="توزيع إجمالي حجوزاتك والكشوفات المكتملة وحالات عدم الحضور عبر الأيام"
                            data={overview.daily_trend}
                            loading={loading}
                        />
                    </div>

                    <div className="xl:col-span-4">
                        <StatusDonutChart
                            title="توزيع حالات المواعيد"
                            subtitle="تحليل تفصيلي لحالة كافة حجوزاتك"
                            slices={overview.status_breakdown}
                            totalCount={s.total_appointments}
                            completionRate={s.completion_rate}
                            loading={loading}
                        />
                    </div>
                </div>

                {/* 5. Bottom Row: Top Services + Busiest Days of Week */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                    <RankedBreakdownCard
                        title="أكثر الكشوفات والإجراءات طلباً"
                        subtitle="توزيع الحجوزات والإيرادات حسب نوع الكشف الطبي"
                        icon={<ClipboardList className="w-4 h-4 text-[#005ab5]" />}
                        items={serviceItems}
                        accentColor="#005ab5"
                    />

                    <RankedBreakdownCard
                        title="توزيع الحجوزات حسب أيام الأسبوع"
                        subtitle="الأيام الأكثر إقبالاً على عيادتك"
                        icon={<CalendarDays className="w-4 h-4 text-emerald-600" />}
                        items={weekdayItems}
                        accentColor="#059669"
                    />
                </div>
            </div>
        </DoctorDashboardLayout>
    );
}

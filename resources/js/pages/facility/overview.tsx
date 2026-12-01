import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Head } from '@inertiajs/react';
import {
    CalendarCheck2,
    CheckCircle2,
    UserX,
    Clock,
    Users,
    Stethoscope,
    UserCheck,
    Wallet,
    Activity,
} from 'lucide-react';
import { FacilityDashboardLayout } from '@/layouts/facility-dashboard-layout';
import { MetricCard } from '@/components/common/metric-card';
import {
    OverviewRangeBar,
    DailyTrendChart,
    StatusDonutChart,
    RankedBreakdownCard,
    DoctorsPresenceCard,
    type FacilityOverviewPayload,
    type OverviewRange,
    type RankedBarItem,
} from '@/components/analytics';

interface FacilityOverviewPageProps {
    facility: {
        id: number;
        name: string;
        branch_name?: string;
        logo_url?: string | null;
    };
    metrics: {
        waitingCount?: number;
        doctorsCount?: number;
        specialtiesCount?: number;
        totalToday?: number;
        receptionistsCount?: number;
    };
    canManageFacility: boolean;
    overview: FacilityOverviewPayload;
}

const formatCurrency = (val: number): string =>
    `${val.toLocaleString('en-US', { maximumFractionDigits: 0 })} ر.س`;

export default function FacilityOverviewPage({
    facility,
    metrics,
    canManageFacility,
    overview: initialOverview,
}: FacilityOverviewPageProps) {
    const [overview, setOverview] = useState<FacilityOverviewPayload>(initialOverview);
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

    const fetchOverview = useCallback(
        async (targetRange: OverviewRange) => {
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            const seq = ++seqRef.current;

            setLoading(true);
            try {
                const params = new URLSearchParams({
                    facility_id: String(facility.id),
                    range: targetRange,
                });
                const res = await fetch(`/api/facility/overview?${params.toString()}`, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (!res.ok) return;
                const data: FacilityOverviewPayload = await res.json();
                if (seq === seqRef.current) {
                    setOverview(data);
                }
            } catch {
                // ignore aborts/network transients
            } finally {
                if (seq === seqRef.current) {
                    setLoading(false);
                }
            }
        },
        [facility.id]
    );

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
    const isAdminView = canManageFacility || overview.role_view === 'admin';

    const specialtyItems: RankedBarItem[] = useMemo(
        () =>
            overview.specialties_breakdown.map((spec) => ({
                key: spec.id,
                label: spec.name,
                sublabel: `${spec.doctors_count} طبيب معتمد`,
                valueText: `${spec.appointments_count} موعد (${spec.share_percentage}%)`,
                percentage: spec.share_percentage,
                color: '#005ab5',
            })),
        [overview.specialties_breakdown]
    );

    return (
        <FacilityDashboardLayout
            activeTab="overview"
            facilityName={facility.name}
            branchName={facility.branch_name}
            facilityLogo={facility.logo_url}
            counts={{
                waiting: metrics?.waitingCount ?? s.waiting_now_count,
                doctors: metrics?.doctorsCount ?? s.total_doctors,
                specialties: metrics?.specialtiesCount ?? s.total_specialties,
                appointments: metrics?.totalToday ?? s.today_total,
                receptionists: metrics?.receptionistsCount ?? s.total_receptionists,
            }}
        >
            <Head title={`نظرة عامة والتحليلات - ${facility.name}`} />

            <div className="space-y-5 sm:space-y-6">
                {/* 1. Header & Time Range Control */}
                <OverviewRangeBar
                    title={isAdminView ? 'النظرة العامة وتحليلات أداء المنشأة' : 'النظرة العامة لحركة الاستقبال والعيادات'}
                    subtitle={
                        isAdminView
                            ? 'ملخص شامل لكافة المواعيد عبر جميع الأيام، نسب الإنجاز والغياب، أداء الأطباء والأقسام الطبية.'
                            : 'متابعة شاملة لإجمالي الحجوزات، الحالات المكتملة والغائبة، وحالة تواجد الأطباء بالعيادات الآن.'
                    }
                    badge={isAdminView ? 'إدارة المنشأة' : 'قسم الاستقبال'}
                    range={range}
                    onRangeChange={handleRangeChange}
                    onRefresh={handleRefresh}
                    loading={loading}
                    generatedAt={overview.generated_at}
                />

                {/* 2. Primary KPI Summary Row (2-col on mobile, 4-col on desktop) */}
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
                        title="الأطباء المتاحون الآن"
                        value={`${s.available_doctors_now} / ${s.total_doctors}`}
                        subtitle="حاضرون ويستقبلون المرضى"
                        icon={<Users className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-purple-600" />}
                        iconBg="bg-purple-50"
                    />
                </div>

                {/* 3. Secondary Operational Strip (Compact Live & Financial Summary) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-cyan-50/50 border border-cyan-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-cyan-600 border border-cyan-100 flex items-center justify-center shrink-0">
                            <Activity className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                بالانتظار / قيد الكشف
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                {s.waiting_now_count + s.in_consultation_now_count}
                            </span>
                            <span className="text-[10px] text-cyan-700 font-bold block truncate">
                                انتظار {s.waiting_now_count} • كشف {s.in_consultation_now_count}
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-2xl bg-teal-50/50 border border-teal-200/70 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                            <Stethoscope className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 block truncate">
                                الأقسام والتخصصات
                            </span>
                            <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                {s.total_specialties}
                            </span>
                            <span className="text-[10px] text-teal-700 font-bold block truncate">
                                تخصصات طبية مفعلة
                            </span>
                        </div>
                    </div>

                    {isAdminView ? (
                        <>
                            <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/70 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-white text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                                    <UserCheck className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[11px] font-bold text-slate-500 block truncate">
                                        موظفو الاستقبال
                                    </span>
                                    <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                        {s.total_receptionists}
                                    </span>
                                    <span className="text-[10px] text-indigo-700 font-bold block truncate">
                                        كادر الاستقبال والطابور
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
                                        {formatCurrency(s.completed_revenue ?? 0)}
                                    </span>
                                    <span className="text-[10px] text-emerald-700 font-bold block truncate">
                                        المحصل: {formatCurrency(s.paid_revenue ?? 0)}
                                    </span>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/70 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-white text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                                    <Clock className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[11px] font-bold text-slate-500 block truncate">
                                        الحجوزات القادمة
                                    </span>
                                    <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                        {s.active_upcoming_count}
                                    </span>
                                    <span className="text-[10px] text-indigo-700 font-bold block truncate">
                                        مواعيد مؤكدة قادمة
                                    </span>
                                </div>
                            </div>

                            <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-white text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                                    <CalendarCheck2 className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[11px] font-bold text-slate-500 block truncate">
                                        مواعيد اليوم
                                    </span>
                                    <span className="text-lg font-black text-slate-900 font-['Cairo'] block leading-tight">
                                        {s.today_total}
                                    </span>
                                    <span className="text-[10px] text-emerald-700 font-bold block truncate">
                                        إجمالي حجوزات اليوم
                                    </span>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* 4. Primary Charts Row: Equal-Height Trend (8 cols) + Status Donut (4 cols) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    <div className="xl:col-span-8">
                        <DailyTrendChart
                            title="حركة المواعيد والكشوفات عبر الأيام"
                            subtitle="مقارنة إجمالي الحجوزات اليومية بالحالات المكتملة وحالات عدم الحضور"
                            data={overview.daily_trend}
                            loading={loading}
                        />
                    </div>

                    <div className="xl:col-span-4">
                        <StatusDonutChart
                            title="توزيع حالات المواعيد"
                            subtitle="النسب التفصيلية لحالات كافة الحجوزات"
                            slices={overview.status_breakdown}
                            totalCount={s.total_appointments}
                            completionRate={s.completion_rate}
                            loading={loading}
                        />
                    </div>
                </div>

                {/* 5. Performance & Breakdown Row: Equal-Height Doctors (8 cols) + Departments (4 cols) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    <div className={isAdminView ? 'xl:col-span-8' : 'xl:col-span-12'}>
                        <DoctorsPresenceCard
                            doctors={overview.doctors_performance}
                            availableNow={s.available_doctors_now}
                            totalDoctors={s.total_doctors}
                        />
                    </div>

                    {isAdminView && (
                        <div className="xl:col-span-4">
                            <RankedBreakdownCard
                                title="توزيع المواعيد حسب الأقسام"
                                subtitle="أكثر التخصصات الطبية طلباً داخل المنشأة"
                                icon={<Stethoscope className="w-4 h-4 text-teal-600" />}
                                items={specialtyItems}
                                accentColor="#0d9488"
                            />
                        </div>
                    )}
                </div>
            </div>
        </FacilityDashboardLayout>
    );
}

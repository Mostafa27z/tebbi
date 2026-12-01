import React, { useState, useRef, useCallback } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import { notify } from '@/components/common/toast';
import { LiveSyncIndicator } from '@/components/common/live-sync-indicator';
import { LIVE_SYNC_HEADER, usePollingLiveSync } from '@/hooks/use-live-sync';
import {
    Clock,
    Volume2,
    BellRing,
    CalendarClock,
    CalendarCheck2,
    Calendar,
    Printer,
    CheckCircle2,
    ChevronLeft,
    Building2,
    ArrowUpRight,
    Star,
    CalendarPlus,
} from 'lucide-react';
import TebibyHeader from '@/components/tebiby/header';
import TebibyFooter from '@/components/tebiby/footer';
import { playCallChime } from '@/lib/chime';
import { QrCheckinModal } from '@/components/patient/qr-checkin-modal';
import { PatientTicketModal } from '@/components/patient/patient-ticket-modal';
import { cn, formatArabicDate } from '@/lib/utils';
import {
    PatientWelcomeBanner,
    ActiveAppointmentCard,
    PatientMapNavigator,
    PatientRecordsTabs,
    RateDoctorModal,
    formatDoctorDisplayName,
    formatTimeArabic12h,
    getNameInitials,
    type RateableAppointment,
} from '@/components/patient/portal';

interface PatientPortalProps {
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
    todayAppointment?: any | null;
    upcomingAppointments: any[];
    pastAppointments: any[];
    completedAppointments?: any[];
    missedAppointments?: any[];
    cancelledAppointments?: any[];
    prescriptions: any[];
    medicalRecords: any[];
}

export default function PatientPortal({
    patient,
    stats,
    todayAppointment = null,
    upcomingAppointments = [],
    pastAppointments = [],
    completedAppointments = [],
    missedAppointments = [],
    cancelledAppointments = [],
    prescriptions = [],
    medicalRecords = [],
}: PatientPortalProps) {
    const [activeTab, setActiveTab] = useState<'appointments' | 'prescriptions' | 'records'>('appointments');
    const [checkinModalOpen, setCheckinModalOpen] = useState(false);
    const [ticketQrModalOpen, setTicketQrModalOpen] = useState(false);
    const [ratingAppointment, setRatingAppointment] = useState<RateableAppointment | null>(null);

    const activeAppt = todayAppointment || null;
    const isCompletedToday = activeAppt?.status === 'completed';

    const [liveQueueData, setLiveQueueData] = useState<{
        ticketNumber: number | null;
        currentServingNumber: number | null;
        patientsAhead: number;
        estimatedWaitMinutes: number;
        delayMinutes: number;
        delayReason: string | null;
        status: string;
        isCalled: boolean;
        minutesRemaining: number | null;
        expectedTime: string | null;
    } | null>(null);

    const wasCalledRef = useRef(false);
    const prevDelayRef = useRef<number>(Number(activeAppt?.delay_minutes || 0));
    const prevStatusRef = useRef<string>(activeAppt?.status || '');
    const lastPayloadJsonRef = useRef('');

    const pollStatus = useCallback(async (): Promise<boolean> => {
        if (!activeAppt?.booking_reference || isCompletedToday) return true;
        try {
            const res = await fetch(`/api/queue/${activeAppt.booking_reference}/status`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) return false;

            const data = await res.json();
            const nextJson = JSON.stringify(data);
            if (nextJson !== lastPayloadJsonRef.current) {
                lastPayloadJsonRef.current = nextJson;
                setLiveQueueData(data);
            }

            if (data.isCalled && !wasCalledRef.current) {
                wasCalledRef.current = true;
                playCallChime();
                notify.clinicCall({
                    title: 'حان دورك الآن',
                    message: `يرجى الدخول لغرفة الفحص مع ${formatDoctorDisplayName(activeAppt.doctor?.user?.name)}.`,
                    onReplaySound: playCallChime,
                    duration: 10000,
                });
            }

            const newDelay = Number(data.delayMinutes || 0);
            if (newDelay > prevDelayRef.current) {
                const diff = newDelay - prevDelayRef.current;
                prevDelayRef.current = newDelay;
                playCallChime();
                notify.clinicDelay({
                    title: 'تمديد وقت الكشف',
                    message: `قام ${formatDoctorDisplayName(activeAppt.doctor?.user?.name)} بتمديد وقت الكشف (+${diff} دقيقة). موعدك المحدّث: ${data.expectedTime}`,
                    badge: `+${diff} دقيقة`,
                    duration: 10000,
                });
            }

            if (data.appointmentStatus === 'completed' && prevStatusRef.current !== 'completed') {
                prevStatusRef.current = 'completed';
                router.reload({
                    only: [
                        'todayAppointment',
                        'upcomingAppointments',
                        'pastAppointments',
                        'completedAppointments',
                        'prescriptions',
                        'stats',
                    ],
                    async: true,
                    showProgress: false,
                    headers: { [LIVE_SYNC_HEADER]: '1' },
                });
            } else if (data.appointmentStatus) {
                prevStatusRef.current = data.appointmentStatus;
            }

            return true;
        } catch {
            return false;
        }
    }, [activeAppt?.booking_reference, activeAppt?.doctor?.user?.name, isCompletedToday]);

    const liveSync = usePollingLiveSync(pollStatus, {
        enabled: Boolean(activeAppt?.booking_reference && !isCompletedToday),
        intervalMs: 3000,
        immediate: true,
    });

    const clinicLoc = activeAppt?.clinic_location || activeAppt?.doctor?.clinic || {
        name: '',
        city: '',
        district: '',
        phone: '',
        latitude: 24.7136,
        longitude: 46.6753,
    };

    const handleOpenCheckin = useCallback(() => setCheckinModalOpen(true), []);
    const handleCloseCheckin = useCallback(() => setCheckinModalOpen(false), []);
    const handleOpenTicketQr = useCallback(() => setTicketQrModalOpen(true), []);
    const handleCloseTicketQr = useCallback(() => setTicketQrModalOpen(false), []);

    const latestPrescriptionId =
        activeAppt?.prescription?.id || (prescriptions.length > 0 ? prescriptions[0]?.id : null);

    const computedStats = stats ?? {
        upcomingCount: upcomingAppointments.length,
        completedCount: completedAppointments.length,
        prescriptionsCount: prescriptions.length,
        reviewsCount: pastAppointments.filter((a) => Boolean(a.review)).length,
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] flex flex-col font-['Tajawal']" dir="rtl">
            <Head title="نَسَق خفَّاق - حسابي ومواعيدي وسجلي الطبي" />

            <TebibyHeader />

            <main className="flex-1 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 w-full space-y-5 sm:space-y-6">
                {/* 1. Clean Patient Profile & Quick Summary Strip */}
                <PatientWelcomeBanner patient={patient} stats={computedStats} />

                {/* 2. Today's Visit Card (Clean White Executive Surface — No Loud Gradients) */}
                {activeAppt ? (
                    isCompletedToday ? (
                        <section className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 border-r-4 border-r-emerald-500 shadow-xs">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                                <div className="space-y-2.5 min-w-0">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>اكتمل كشفك الطبي لليوم بنجاح</span>
                                    </span>

                                    <h2 className="text-lg sm:text-xl font-black font-['Cairo'] text-slate-900 leading-snug">
                                        تم إنهاء جلستك مع {formatDoctorDisplayName(activeAppt.doctor?.user?.name)}
                                    </h2>

                                    <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
                                        تم توثيق ملفك الطبي والروشتة الإلكترونية المعتمدة باسم{' '}
                                        <strong className="text-slate-700">{clinicLoc.name || 'المنشأة الطبية'}</strong>.
                                        يمكنك طباعة الروشتة أو تقييم تجربتك مع الطبيب مباشرة.
                                    </p>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 pt-1 font-bold">
                                        <span className="inline-flex items-center gap-1.5 font-mono">
                                            <Calendar className="w-3.5 h-3.5 text-[#005ab5]" />
                                            <span>{formatArabicDate(activeAppt.appointment_date)}</span>
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 font-mono">
                                            <Clock className="w-3.5 h-3.5 text-[#005ab5]" />
                                            <span>{formatTimeArabic12h(activeAppt.appointment_time)}</span>
                                        </span>
                                        {clinicLoc.name && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                                <span>{clinicLoc.name}</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Structured Action Stack: Print Rx + Rate Doctor + Follow-up */}
                                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 w-full lg:w-64 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                                    {latestPrescriptionId && (
                                        <a
                                            href={`/prescriptions/${latestPrescriptionId}/pdf`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="w-full px-5 py-2.5 rounded-xl bg-[#005ab5] hover:bg-[#00458e] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors font-['Cairo']"
                                        >
                                            <Printer className="w-4 h-4 shrink-0" />
                                            <span>عرض وطباعة الروشتة (PDF)</span>
                                        </a>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setRatingAppointment(activeAppt)}
                                        className={cn(
                                            'w-full px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer border',
                                            activeAppt.review
                                                ? 'bg-amber-50 hover:bg-amber-100/80 text-amber-800 border-amber-200'
                                                : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-2xs'
                                        )}
                                    >
                                        <Star
                                            className={cn(
                                                'w-4 h-4 shrink-0',
                                                activeAppt.review
                                                    ? 'fill-amber-400 text-amber-500'
                                                    : 'fill-white text-white'
                                            )}
                                        />
                                        <span>
                                            {activeAppt.review
                                                ? `تقييمك (${activeAppt.review.rating}/5) • تعديل`
                                                : 'قيّم تجربتك مع الطبيب'}
                                        </span>
                                    </button>

                                    <Link
                                        href="/doctors"
                                        className="w-full px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                                    >
                                        <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                                        <span>حجز موعد متابعة جديد</span>
                                    </Link>
                                </div>
                            </div>
                        </section>
                    ) : (
                        /* Active Live Queue Today Card */
                        <div className="space-y-4">
                            <LiveSyncIndicator
                                variant="bar"
                                sync={liveSync}
                                title="المتابعة المباشرة لموعد اليوم وحالة الطابور الفعلي"
                            />

                            {liveQueueData?.isCalled && (
                                <div className="p-4 sm:p-5 rounded-3xl bg-white shadow-sm border border-slate-200/80 border-r-4 border-r-emerald-500 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <div className="flex items-center gap-3.5 text-center sm:text-right">
                                        <div className="relative w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80 flex items-center justify-center shrink-0">
                                            <Volume2 className="w-6 h-6" />
                                            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white" />
                                            </span>
                                        </div>
                                        <div>
                                            <h3 className="text-base sm:text-lg font-black text-slate-900 font-['Cairo']">
                                                حان دورك الآن! تفضل بالدخول للعيادة
                                            </h3>
                                            <p className="text-xs text-slate-600 mt-0.5">
                                                {formatDoctorDisplayName(activeAppt.doctor?.user?.name)} بانتظارك الآن داخل غرفة الفحص السريري.
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={playCallChime}
                                        className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors shrink-0 flex items-center gap-2 cursor-pointer"
                                    >
                                        <BellRing className="w-4 h-4 text-emerald-600" />
                                        <span>رنين التنبيه</span>
                                    </button>
                                </div>
                            )}

                            {liveQueueData && liveQueueData.delayMinutes > 0 && (
                                <div className="p-4 sm:p-5 rounded-3xl bg-white shadow-xs border border-slate-200/80 border-r-4 border-r-amber-500 flex items-start gap-3.5">
                                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/80 flex items-center justify-center shrink-0">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h4 className="font-black font-['Cairo'] text-sm text-slate-900">
                                                تنويه من العيادة: تم تمديد وقت الانتظار (+{liveQueueData.delayMinutes} دقيقة)
                                            </h4>
                                            {liveQueueData.expectedTime && (
                                                <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 font-mono font-bold text-amber-900 text-xs inline-flex items-center gap-1.5">
                                                    <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
                                                    <span>موعدك الجديد المتوقع: {liveQueueData.expectedTime}</span>
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                            {liveQueueData.delayReason ||
                                                'نعتذر عن التأخير: تستدعي الحالة الحالية وقتاً إضافياً لتقديم العناية الطبية اللازمة.'}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                <ActiveAppointmentCard
                                    activeAppt={activeAppt}
                                    clinicLoc={clinicLoc}
                                    liveQueueData={liveQueueData}
                                    onOpenCheckin={handleOpenCheckin}
                                    onOpenTicketQr={handleOpenTicketQr}
                                />

                                <PatientMapNavigator clinicLoc={clinicLoc} />
                            </div>
                        </div>
                    )
                ) : (
                    <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#005ab5] flex items-center justify-center shrink-0">
                                <CalendarCheck2 className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo']">
                                    لا توجد مواعيد مجدولة لهذا اليوم
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    يمكنك استعراض سجلك الطبي والروشتات أدناه أو حجز موعد جديد في أي وقت.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/doctors"
                            className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-[#005ab5] hover:bg-[#00458e] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 shadow-xs"
                        >
                            <span>حجز كشف جديد</span>
                            <ChevronLeft className="w-4 h-4" />
                        </Link>
                    </div>
                )}

                {/* 3. Upcoming Future Appointments Section */}
                {upcomingAppointments && upcomingAppointments.length > 0 && (
                    <section className="space-y-3.5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#005ab5] flex items-center justify-center">
                                    <Calendar className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo']">
                                        المواعيد القادمة ({upcomingAppointments.length})
                                    </h3>
                                    <p className="text-[11px] text-slate-500">حجوزاتك المؤكدة للأيام القادمة</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {upcomingAppointments.map((appt: any) => (
                                <div
                                    key={appt.id}
                                    className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 hover:border-blue-200 hover:shadow-sm transition-all flex flex-col justify-between gap-4"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-blue-50 text-[#005ab5] border border-blue-100 inline-flex items-center gap-1">
                                                <CalendarClock className="w-3 h-3" />
                                                <span>موعد قادم</span>
                                            </span>
                                            <span className="text-[11px] font-mono font-bold text-slate-400">
                                                #{appt.booking_reference}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-3 min-w-0">
                                            {appt.doctor?.user?.avatar ? (
                                                <img
                                                    src={appt.doctor.user.avatar}
                                                    alt={appt.doctor?.user?.name || 'الطبيب'}
                                                    className="w-11 h-11 rounded-2xl object-cover ring-1 ring-slate-200 shrink-0"
                                                />
                                            ) : (
                                                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#005ab5] font-black text-sm flex items-center justify-center font-['Cairo'] shrink-0">
                                                    {getNameInitials(appt.doctor?.user?.name)}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <h4 className="font-black text-slate-900 text-xs sm:text-sm font-['Cairo'] truncate">
                                                    {formatDoctorDisplayName(appt.doctor?.user?.name)}
                                                </h4>
                                                <p className="text-[11px] text-[#005ab5] font-bold truncate">
                                                    {appt.doctor?.specialty?.name_ar || 'استشاري العيادة'}
                                                </p>
                                                <p className="text-[10.5px] text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                                                    <Building2 className="w-3 h-3 shrink-0" />
                                                    <span className="truncate">
                                                        {appt.facility?.name || appt.doctor?.clinic?.name || 'المنشأة الطبية'}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-500 text-[11px]">تاريخ الموعد:</span>
                                                <span className="font-bold text-slate-900 font-mono">
                                                    {formatArabicDate(appt.appointment_date)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-500 text-[11px]">توقيت الحضور:</span>
                                                <span className="font-bold text-slate-900 font-mono">
                                                    {formatTimeArabic12h(appt.appointment_time)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                                        <span className="text-emerald-700 font-bold text-[11px]">
                                            حجز مؤكد بالنظام
                                        </span>
                                        <Link
                                            href={`/queue/${appt.booking_reference}`}
                                            className="inline-flex items-center gap-1 text-[#005ab5] font-bold text-xs hover:underline"
                                        >
                                            <span>تفاصيل التذكرة</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* 4. Unified Patient History & Prescriptions Workspace */}
                <PatientRecordsTabs
                    activeTab={activeTab}
                    onChangeTab={setActiveTab}
                    pastAppointments={pastAppointments}
                    completedAppointments={completedAppointments}
                    missedAppointments={missedAppointments}
                    cancelledAppointments={cancelledAppointments}
                    prescriptions={prescriptions}
                    medicalRecords={medicalRecords}
                    onRateAppointment={setRatingAppointment}
                />

                {/* Modals: Doctor Rating + Checkin + Ticket QR */}
                <RateDoctorModal
                    appointment={ratingAppointment}
                    onClose={() => setRatingAppointment(null)}
                />

                {activeAppt && (
                    <>
                        <QrCheckinModal
                            isOpen={checkinModalOpen}
                            onClose={handleCloseCheckin}
                            appointmentId={activeAppt.id}
                            facilityId={clinicLoc.id}
                            facilityName={clinicLoc.name}
                            expectedFacilityCode={clinicLoc.checkin_code || `TEBBY-FAC-${clinicLoc.id || 1}`}
                        />
                        <PatientTicketModal
                            isOpen={ticketQrModalOpen}
                            onClose={handleCloseTicketQr}
                            appointment={activeAppt}
                            facilityName={clinicLoc.name}
                        />
                    </>
                )}
            </main>

            <TebibyFooter />
        </div>
    );
}

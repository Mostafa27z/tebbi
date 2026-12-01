import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { notify } from '@/components/common/toast';
import { Volume2, Clock, BellRing, X, Stethoscope, CheckCircle2 } from 'lucide-react';
import { FacilityDashboardLayout } from '@/layouts/facility-dashboard-layout';
import { FacilityQrModal } from '@/components/facility/facility-qr-modal';
import { playCallChime } from '@/lib/chime';
import { usePollingLiveSync } from '@/hooks/use-live-sync';
import { Pagination, usePagination } from '@/components/common';
import {
    ReceptionDoctor,
    ReceptionAppointment,
    ReceptionSpecialtyItem,
    ReceptionMetrics,
    ReceptionKpiCards,
    ReceptionQueueToolbar,
    ReceptionQueueTable,
    PaymentCollectionModal,
    WalkInTicketModal,
} from '@/components/facility/dashboard';

interface LiveClinicEvent {
    id: string;
    type: 'call_next' | 'delay_added' | 'consultation_completed' | string;
    doctor_id: number;
    doctor_name: string;
    specialty_name?: string;
    patient_name: string;
    ticket_number?: number;
    booking_reference?: string;
    added_minutes?: number;
    total_delay_minutes?: number;
    delay_reason?: string;
    affected_count?: number;
    appointment_id: number;
    message: string;
    created_at: string;
    timestamp_ms: number;
}

interface Props {
    facility: {
        id: number;
        name: string;
        branch_name: string;
        type: 'hospital' | 'clinic';
        moh_license_no?: string;
        city: string;
        district: string;
        address: string;
        phone: string;
        group?: { name_ar: string };
    };
    facilities: Array<{ id: number; name: string }>;
    metrics: ReceptionMetrics;
    doctors: ReceptionDoctor[];
    specialties: ReceptionSpecialtyItem[];
    todayAppointments: ReceptionAppointment[];
    selectedDateFilter?: string;
    todayDate?: string;
    initialLiveEvents?: LiveClinicEvent[];
}

const stripLeadingIcons = (text: string): string =>
    text.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\s]+/gu, '').trim();

const getDismissedAlertIds = (facilityId: number | string): Set<string> => {
    if (typeof window === 'undefined') return new Set();
    try {
        const raw = sessionStorage.getItem(`tebbi_dismissed_alerts_${facilityId}`);
        return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
        return new Set();
    }
};

const persistDismissedAlertId = (facilityId: number | string, alertId: string) => {
    if (typeof window === 'undefined') return;
    try {
        const set = getDismissedAlertIds(facilityId);
        set.add(alertId);
        const arr = Array.from(set).slice(-150);
        sessionStorage.setItem(`tebbi_dismissed_alerts_${facilityId}`, JSON.stringify(arr));
    } catch {
        // ignore
    }
};

interface AlertBannerItemProps {
    alert: LiveClinicEvent;
    onDismiss: (id: string) => void;
    onPlayChime: () => void;
}

const AlertBannerItem: React.FC<AlertBannerItemProps> = ({ alert, onDismiss, onPlayChime }) => {
    const [timeLeft, setTimeLeft] = useState(5);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(interval);
                    onDismiss(alert.id);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [alert.id, onDismiss]);

    const isCall = alert.type === 'call_next';
    const isCompleted = alert.type === 'consultation_completed';

    const typeConfig = isCall
        ? {
              label: 'نداء عيادة مباشر',
              border: 'border-r-emerald-500',
              badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              iconBox: 'bg-emerald-50 text-emerald-600 ring-emerald-200/80',
              btn: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200',
              progress: 'bg-emerald-500',
          }
        : isCompleted
        ? {
              label: 'اكتمال الكشف والوصفة',
              border: 'border-r-blue-500',
              badge: 'bg-blue-50 text-blue-700 border-blue-200',
              iconBox: 'bg-blue-50 text-blue-600 ring-blue-200/80',
              btn: 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200',
              progress: 'bg-blue-500',
          }
        : {
              label: 'تمديد وقت كشف',
              border: 'border-r-amber-500',
              badge: 'bg-amber-50 text-amber-800 border-amber-200',
              iconBox: 'bg-amber-50 text-amber-600 ring-amber-200/80',
              btn: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200',
              progress: 'bg-amber-500',
          };

    return (
        <div
            className={`relative p-4 sm:p-5 rounded-3xl bg-white shadow-md border border-slate-200/80 border-r-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 overflow-hidden ${typeConfig.border}`}
        >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div
                    className={`relative w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ring-1 ${typeConfig.iconBox}`}
                >
                    {isCall ? (
                        <>
                            <BellRing className="w-5 h-5" />
                            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white" />
                            </span>
                        </>
                    ) : isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                    ) : (
                        <Clock className="w-5 h-5" />
                    )}
                </div>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${typeConfig.badge}`}>
                            {typeConfig.label}
                        </span>
                        <span className="text-xs font-bold text-slate-600">
                            {alert.doctor_name} {alert.specialty_name ? `(${alert.specialty_name})` : ''}
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 font-['Cairo'] mt-1 leading-relaxed">
                        {stripLeadingIcons(alert.message)}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                    type="button"
                    onClick={onPlayChime}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${typeConfig.btn}`}
                >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>جرس النداء</span>
                </button>
                <button
                    type="button"
                    onClick={() => onDismiss(alert.id)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer flex items-center gap-1"
                    title="إغلاق التنبيه فوراً"
                >
                    <X className="w-4 h-4" />
                    <span className="text-[10px] font-mono text-slate-400 font-bold">{timeLeft}ث</span>
                </button>
            </div>

            {/* 5-second progress countdown indicator */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 overflow-hidden">
                <div
                    className={`h-full ${typeConfig.progress} transition-all duration-1000 ease-linear`}
                    style={{ width: `${(timeLeft / 5) * 100}%` }}
                />
            </div>
        </div>
    );
};

const normalizeQueueFilter = (filter: string, todayDate: string): string => {
    if (!filter || filter === 'active') return 'active';
    if (filter === 'all') return 'all';
    if (filter === 'today' || (todayDate && filter === todayDate)) return 'today';
    return filter;
};

const resolveQueueEndpoint = (filter: string, facilityId: number, todayDate: string): string => {
    const normalized = normalizeQueueFilter(filter, todayDate);
    const params = new URLSearchParams({ facility_id: String(facilityId) });
    if (normalized === 'active') {
        return `/api/facility/queue/active?${params.toString()}`;
    }
    if (normalized === 'today') {
        return `/api/facility/queue/today?${params.toString()}`;
    }
    if (normalized === 'all') {
        return `/api/facility/queue/all?${params.toString()}`;
    }
    return `/api/facility/queue/date/${encodeURIComponent(normalized)}?${params.toString()}`;
};

const resolveDashboardUrl = (filter: string, todayDate: string): string => {
    const normalized = normalizeQueueFilter(filter, todayDate);
    if (normalized === 'active') return '/facility/dashboard/active';
    if (normalized === 'today') return '/facility/dashboard/today';
    if (normalized === 'all') return '/facility/dashboard/all';
    return `/facility/dashboard/date/${encodeURIComponent(normalized)}`;
};

export default function FacilityDashboard({
    facility,
    metrics: initialMetrics,
    doctors = [],
    specialties = [],
    todayAppointments: initialAppointments = [],
    selectedDateFilter = 'active',
    todayDate = '',
    initialLiveEvents = [],
}: Props) {
    const { props } = usePage();
    const authUser = (props as any).auth?.user;
    const canManageStaff = Boolean(authUser?.role === 'admin' || authUser?.is_group_admin || authUser?.is_facility_admin);

    const [activeDateFilter, setActiveDateFilter] = useState<string>(() =>
        normalizeQueueFilter(selectedDateFilter, todayDate)
    );
    const [isTabLoading, setIsTabLoading] = useState(false);
    const [liveMetrics, setLiveMetrics] = useState<ReceptionMetrics>(initialMetrics);
    const [liveAppointments, setLiveAppointments] = useState<ReceptionAppointment[]>(initialAppointments);
    const [activeAlerts, setActiveAlerts] = useState<LiveClinicEvent[]>(() => {
        const dismissed = getDismissedAlertIds(facility.id);
        const now = Date.now();
        return initialLiveEvents
            .filter((e) => {
                if (dismissed.has(e.id)) return false;
                const t = e.timestamp_ms || (e.created_at ? new Date(e.created_at).getTime() : 0);
                if (t > 0 && now - t > 30000) return false;
                return true;
            })
            .slice(0, 3);
    });

    const activeDateFilterRef = useRef<string>(activeDateFilter);
    const isTabLoadingRef = useRef<boolean>(false);
    const abortControllerRef = useRef<AbortController | null>(null);
    const requestSeqRef = useRef<number>(0);

    const seenEventIdsRef = useRef<Set<string>>(
        new Set([...initialLiveEvents.map((e) => e.id), ...Array.from(getDismissedAlertIds(facility.id))])
    );
    const prevApptMapRef = useRef<Map<number, { status: string; delay: number }>>(
        new Map(initialAppointments.map((a) => [a.id, { status: a.status, delay: Number(a.delay_minutes || 0) }]))
    );

    useEffect(() => {
        const normalized = normalizeQueueFilter(selectedDateFilter, todayDate);
        activeDateFilterRef.current = normalized;
        setActiveDateFilter(normalized);
        setLiveMetrics(initialMetrics);
        setLiveAppointments(initialAppointments);
        prevApptMapRef.current = new Map(
            initialAppointments.map((a) => [a.id, { status: a.status, delay: Number(a.delay_minutes || 0) }])
        );
    }, [initialMetrics, initialAppointments, selectedDateFilter, todayDate]);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    // Dedicated endpoint fetcher per queue view with AbortController + sequence guard to prevent stale overwrites
    const fetchQueueView = useCallback(
        async (targetFilter: string, options: { isBackgroundPoll?: boolean } = {}): Promise<boolean> => {
            const { isBackgroundPoll = false } = options;
            const normalizedFilter = normalizeQueueFilter(targetFilter, todayDate);

            // Never interrupt an active user-initiated tab switch with a background poll
            if (isBackgroundPoll && isTabLoadingRef.current) {
                return true;
            }

            if (!isBackgroundPoll) {
                abortControllerRef.current?.abort();
                isTabLoadingRef.current = true;
                setIsTabLoading(true);
            }

            const controller = new AbortController();
            abortControllerRef.current = controller;
            const seq = ++requestSeqRef.current;

            try {
                const endpoint = resolveQueueEndpoint(normalizedFilter, facility.id, todayDate);
                const res = await fetch(endpoint, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (!res.ok) return false;

                const data = await res.json();

                // Discard stale responses if the user switched to another tab/date while this request was in flight
                if (seq !== requestSeqRef.current || normalizedFilter !== activeDateFilterRef.current) {
                    return true;
                }

                const incomingEvents: LiveClinicEvent[] = Array.isArray(data.events) ? data.events : [];
                const incomingAppointments: ReceptionAppointment[] = Array.isArray(data.todayAppointments)
                    ? data.todayAppointments
                    : [];

                let triggeredSound = false;
                const newlyArrivedEvents: LiveClinicEvent[] = [];
                const dismissed = getDismissedAlertIds(facility.id);

                // 1. Check explicit broadcast events from Doctor actions
                for (const evt of incomingEvents) {
                    if (!seenEventIdsRef.current.has(evt.id) && !dismissed.has(evt.id)) {
                        seenEventIdsRef.current.add(evt.id);
                        newlyArrivedEvents.push(evt);
                        if (!triggeredSound) {
                            triggeredSound = true;
                            playCallChime();
                        }
                        const cleanMsg = stripLeadingIcons(evt.message);
                        if (evt.type === 'call_next') {
                            notify.clinicCall({
                                title: 'نداء عيادة فوري',
                                message: cleanMsg,
                                badge: evt.doctor_name,
                                onReplaySound: playCallChime,
                            });
                        } else if (evt.type === 'delay_added') {
                            notify.clinicDelay({
                                title: 'تمديد وقت كشف',
                                message: cleanMsg,
                                badge: evt.added_minutes ? `+${evt.added_minutes} دقيقة` : undefined,
                            });
                        } else if (evt.type === 'consultation_completed') {
                            notify.clinicCall({
                                title: 'اكتمال الكشف والوصفة',
                                message: cleanMsg,
                                badge: evt.doctor_name,
                                onReplaySound: playCallChime,
                            });
                        }
                    }
                }

                // 2. Detect direct appointment transitions ONLY during background polls on the same tab
                if (isBackgroundPoll) {
                    for (const appt of incomingAppointments) {
                        const prev = prevApptMapRef.current.get(appt.id);
                        const curDelay = Number(appt.delay_minutes || 0);

                        if (prev) {
                            if (
                                prev.status !== 'in_consultation' &&
                                appt.status === 'in_consultation' &&
                                newlyArrivedEvents.length === 0
                            ) {
                                if (!triggeredSound) {
                                    triggeredSound = true;
                                    playCallChime();
                                }
                                const ticketNum = appt.queueTicket?.ticket_number || 1;
                                const fallbackCallEvt: LiveClinicEvent = {
                                    id: `auto_call_${appt.id}_${Date.now()}`,
                                    type: 'call_next',
                                    doctor_id: appt.doctor.id,
                                    doctor_name: appt.doctor.user.name,
                                    specialty_name: appt.doctor.specialty?.name_ar,
                                    patient_name: appt.patient.name,
                                    ticket_number: ticketNum,
                                    booking_reference: appt.booking_reference,
                                    appointment_id: appt.id,
                                    message: `استدعى ${appt.doctor.user.name} المريض التالي (${appt.patient.name}) - تذكرة رقم #${ticketNum} للدخول إلى غرفة الفحص الآن.`,
                                    created_at: new Date().toISOString(),
                                    timestamp_ms: Date.now(),
                                };
                                newlyArrivedEvents.push(fallbackCallEvt);
                                notify.clinicCall({
                                    title: 'نداء عيادة فوري',
                                    message: fallbackCallEvt.message,
                                    badge: appt.doctor.user.name,
                                    onReplaySound: playCallChime,
                                });
                            } else if (curDelay > prev.delay && newlyArrivedEvents.length === 0) {
                                const diff = curDelay - prev.delay;
                                if (!triggeredSound) {
                                    triggeredSound = true;
                                    playCallChime();
                                }
                                const fallbackDelayEvt: LiveClinicEvent = {
                                    id: `auto_delay_${appt.id}_${curDelay}_${Date.now()}`,
                                    type: 'delay_added',
                                    doctor_id: appt.doctor.id,
                                    doctor_name: appt.doctor.user.name,
                                    specialty_name: appt.doctor.specialty?.name_ar,
                                    patient_name: appt.patient.name,
                                    added_minutes: diff,
                                    total_delay_minutes: curDelay,
                                    delay_reason: appt.delay_reason || undefined,
                                    appointment_id: appt.id,
                                    message: `قام ${appt.doctor.user.name} بتمديد الكشف بمقدار (+${diff} دقيقة) وتم تحديث مواعيد الانتظار بالجدول تلقائياً.`,
                                    created_at: new Date().toISOString(),
                                    timestamp_ms: Date.now(),
                                };
                                newlyArrivedEvents.push(fallbackDelayEvt);
                                notify.clinicDelay({
                                    title: 'تمديد وقت كشف',
                                    message: fallbackDelayEvt.message,
                                    badge: `+${diff} دقيقة`,
                                });
                            }
                        }
                    }
                }

                prevApptMapRef.current = new Map(
                    incomingAppointments.map((a) => [
                        a.id,
                        { status: a.status, delay: Number(a.delay_minutes || 0) },
                    ])
                );

                if (newlyArrivedEvents.length > 0) {
                    setActiveAlerts((prev) => [...newlyArrivedEvents, ...prev].slice(0, 4));
                }

                if (data.metrics) {
                    setLiveMetrics(data.metrics);
                }
                setLiveAppointments(incomingAppointments);
                return true;
            } catch (err: any) {
                if (err?.name === 'AbortError') {
                    return true;
                }
                return false;
            } finally {
                if (!isBackgroundPoll && seq === requestSeqRef.current) {
                    isTabLoadingRef.current = false;
                    setIsTabLoading(false);
                }
            }
        },
        [facility.id, todayDate]
    );

    const handleSelectDateFilter = useCallback(
        (nextFilter: string) => {
            const normalized = normalizeQueueFilter(nextFilter, todayDate);
            activeDateFilterRef.current = normalized;
            setActiveDateFilter(normalized);

            if (typeof window !== 'undefined') {
                const targetUrl = resolveDashboardUrl(normalized, todayDate);
                if (window.location.pathname !== targetUrl) {
                    window.history.replaceState(window.history.state, '', targetUrl);
                }
            }

            void fetchQueueView(normalized, { isBackgroundPoll: false });
        },
        [fetchQueueView, todayDate]
    );

    // Real-time background sync every 3 seconds against the CURRENT tab's dedicated endpoint
    const pollLiveSync = useCallback(async (): Promise<boolean> => {
        return fetchQueueView(activeDateFilterRef.current, { isBackgroundPoll: true });
    }, [fetchQueueView]);

    const liveSync = usePollingLiveSync(pollLiveSync, {
        intervalMs: 3000,
    });

    const [ticketModalOpen, setTicketModalOpen] = useState(false);
    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [paymentAppointment, setPaymentAppointment] = useState<ReceptionAppointment | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [selectedDoctorId, setSelectedDoctorId] = useState<string | number>('all');
    const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string | number>('all');
    const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

    const handleCheckIn = useCallback((appointmentId: number) => {
        setActionLoadingId(appointmentId);
        router.post(
            `/facility/appointments/${appointmentId}/check-in`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setActionLoadingId(null),
            }
        );
    }, []);

    const handleConfirmBooking = useCallback((appointmentId: number) => {
        setActionLoadingId(appointmentId);
        router.post(
            `/facility/appointments/${appointmentId}/confirm-booking`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setActionLoadingId(null),
            }
        );
    }, []);

    const handleStatusChange = useCallback((appointmentId: number, newStatus: string) => {
        setActionLoadingId(appointmentId);
        router.post(
            `/facility/appointments/${appointmentId}/status`,
            { status: newStatus },
            {
                preserveScroll: true,
                onFinish: () => setActionLoadingId(null),
            }
        );
    }, []);

    const filteredTodayAppointments = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return liveAppointments.filter((a) => {
            const matchesSearch =
                !q ||
                a.booking_reference.toLowerCase().includes(q) ||
                a.patient.name.toLowerCase().includes(q) ||
                a.doctor.user.name.toLowerCase().includes(q) ||
                (a.patient.phone && a.patient.phone.includes(q));

            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'confirmed'
                    ? a.status === 'confirmed' || a.status === 'booked'
                    : a.status === statusFilter);

            const matchesDoctor = selectedDoctorId === 'all' || a.doctor.id === Number(selectedDoctorId);

            const matchesSpecialty =
                selectedSpecialtyId === 'all' ||
                a.doctor.specialty_id === Number(selectedSpecialtyId) ||
                a.doctor.specialty?.id === Number(selectedSpecialtyId);

            return matchesSearch && matchesStatus && matchesDoctor && matchesSpecialty;
        });
    }, [liveAppointments, searchQuery, statusFilter, selectedDoctorId, selectedSpecialtyId]);

    const {
        paginatedItems: paginatedAppointments,
        currentPage,
        setCurrentPage,
        pageSize,
        setPageSize,
        totalItems,
    } = usePagination(filteredTodayAppointments, {
        initialPageSize: 10,
        resetDependencies: [activeDateFilter, searchQuery, statusFilter, selectedDoctorId, selectedSpecialtyId],
    });

    const activeConsultations = useMemo(
        () => liveAppointments.filter((a) => a.status === 'in_consultation'),
        [liveAppointments]
    );

    const handleOpenWalkIn = useCallback(() => setTicketModalOpen(true), []);
    const handleCloseWalkIn = useCallback(() => setTicketModalOpen(false), []);
    const handleOpenQr = useCallback(() => setQrModalOpen(true), []);
    const handleCloseQr = useCallback(() => setQrModalOpen(false), []);
    const handleClosePayment = useCallback(() => setPaymentAppointment(null), []);
    const dismissAlert = useCallback(
        (id: string) => {
            setActiveAlerts((prev) => prev.filter((a) => a.id !== id));
            persistDismissedAlertId(facility.id, id);
            seenEventIdsRef.current.add(id);
        },
        [facility.id]
    );

    return (
        <FacilityDashboardLayout
            activeTab="queue"
            facilityName={facility.name}
            branchName={facility.branch_name}
            counts={{
                waiting: liveMetrics.waitingCount,
                doctors: liveMetrics.doctorsCount,
                specialties: specialties?.length || liveMetrics.specialtiesCount,
                appointments: liveMetrics.totalToday,
                receptionists: liveMetrics.receptionistsCount,
            }}
            onOpenWalkInModal={handleOpenWalkIn}
            onOpenQrModal={handleOpenQr}
            liveSync={liveSync}
        >
            <Head title={`استقبال وطابور الحضور - ${facility.name}`} />

            <div className="space-y-6">
                {/* Real-Time Clinic Alerts (Doctor Call Next / Doctor Time Extension / Consultation Completed) */}
                {activeAlerts.length > 0 && (
                    <div className="space-y-3">
                        {activeAlerts.map((alert) => (
                            <AlertBannerItem
                                key={alert.id}
                                alert={alert}
                                onDismiss={dismissAlert}
                                onPlayChime={playCallChime}
                            />
                        ))}
                    </div>
                )}

                {/* Live Now-Serving Strip for Receptionists */}
                {activeConsultations.length > 0 && (
                    <div className="p-4 rounded-3xl bg-emerald-50/90 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <span className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Stethoscope className="w-4.5 h-4.5" />
                            </span>
                            <div>
                                <span className="text-xs font-black text-emerald-950 block font-['Cairo']">
                                    حالات الفحص والمناداة الجارية الآن داخل العيادات ({activeConsultations.length})
                                </span>
                                <span className="text-[11px] text-emerald-700">
                                    مزامنة تلقائية فورية مع شاشات الأطباء والمرضى
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {activeConsultations.map((c) => (
                                <div
                                    key={c.id}
                                    className="px-3.5 py-2 rounded-2xl bg-white border border-emerald-200 shadow-2xs flex items-center gap-2.5 text-xs"
                                >
                                    <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-black font-mono">
                                        #{c.queueTicket?.ticket_number || 1}
                                    </span>
                                    <div>
                                        <span className="font-bold text-gray-900 block">{c.patient.name}</span>
                                        <span className="text-[10px] text-gray-500">
                                            عند {c.doctor.user.name}
                                            {c.delay_minutes && c.delay_minutes > 0 ? ` • ممدد (+${c.delay_minutes} د)` : ''}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <ReceptionKpiCards metrics={liveMetrics} />

                <div className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-xs">
                    <ReceptionQueueToolbar
                        canManageStaff={canManageStaff}
                        receptionistsCount={liveMetrics.receptionistsCount ?? 0}
                        filteredCount={filteredTodayAppointments.length}
                        totalAppointmentsCount={liveAppointments.length}
                        selectedDateFilter={activeDateFilter}
                        onSelectDateFilter={handleSelectDateFilter}
                        isLoadingTab={isTabLoading}
                        todayDate={todayDate}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        statusFilter={statusFilter}
                        onStatusChange={setStatusFilter}
                        selectedDoctorId={selectedDoctorId}
                        onDoctorChange={setSelectedDoctorId}
                        selectedSpecialtyId={selectedSpecialtyId}
                        onSpecialtyChange={setSelectedSpecialtyId}
                        appointments={liveAppointments}
                        doctors={doctors}
                        specialties={specialties}
                    />

                    <div className={`transition-opacity duration-150 ${isTabLoading ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
                        <ReceptionQueueTable
                            appointments={paginatedAppointments}
                            todayDate={todayDate}
                            actionLoadingId={actionLoadingId}
                            onStatusChange={handleStatusChange}
                            onConfirmBooking={handleConfirmBooking}
                            onCheckIn={handleCheckIn}
                            onOpenPayment={setPaymentAppointment}
                        />
                    </div>

                    {filteredTodayAppointments.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-gray-100">
                            <Pagination
                                currentPage={currentPage}
                                totalItems={totalItems}
                                pageSize={pageSize}
                                onPageChange={setCurrentPage}
                                onPageSizeChange={setPageSize}
                                pageSizeOptions={[10, 25, 50]}
                            />
                        </div>
                    )}
                </div>
            </div>

            <PaymentCollectionModal
                appointment={paymentAppointment}
                onClose={handleClosePayment}
            />

            <WalkInTicketModal
                isOpen={ticketModalOpen}
                onClose={handleCloseWalkIn}
                facilityId={facility.id}
                doctors={doctors}
            />

            <FacilityQrModal
                isOpen={qrModalOpen}
                onClose={handleCloseQr}
                facility={facility}
            />
        </FacilityDashboardLayout>
    );
}

import React, { useState, useMemo } from 'react';
import { Link } from '@inertiajs/react';
import {
    Pill,
    Microscope,
    Printer,
    Calendar,
    Clock,
    Building2,
    RotateCcw,
    Star,
    Search,
    CheckCircle2,
    CalendarX2,
    FileText,
    ClipboardList,
} from 'lucide-react';
import { cn, formatArabicDate } from '@/lib/utils';
import { Pagination, usePagination } from '@/components/common';
import { formatDoctorDisplayName, formatTimeArabic12h, getNameInitials } from './helpers';
import type { RateableAppointment } from './rate-doctor-modal';

interface PatientRecordsTabsProps {
    activeTab: 'appointments' | 'prescriptions' | 'records';
    onChangeTab: (tab: 'appointments' | 'prescriptions' | 'records') => void;
    pastAppointments: any[];
    completedAppointments?: any[];
    missedAppointments?: any[];
    cancelledAppointments?: any[];
    prescriptions: any[];
    medicalRecords: any[];
    onRateAppointment: (appointment: RateableAppointment) => void;
}

const DoctorMiniAvatar: React.FC<{ name?: string; avatar?: string | null }> = React.memo(
    ({ name, avatar }) => {
        const [failed, setFailed] = useState(false);
        const showImg = Boolean(avatar) && !failed;

        if (showImg) {
            return (
                <img
                    src={avatar!}
                    alt={name || 'الطبيب'}
                    onError={() => setFailed(true)}
                    className="w-12 h-12 rounded-2xl object-cover ring-1 ring-slate-200 bg-slate-100 shrink-0"
                />
            );
        }

        return (
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#005ab5] ring-1 ring-blue-100 font-black text-sm flex items-center justify-center font-['Cairo'] shrink-0 select-none">
                {getNameInitials(name)}
            </div>
        );
    }
);
DoctorMiniAvatar.displayName = 'DoctorMiniAvatar';

export const PatientRecordsTabs: React.FC<PatientRecordsTabsProps> = React.memo(({
    activeTab,
    onChangeTab,
    pastAppointments = [],
    completedAppointments = [],
    missedAppointments = [],
    cancelledAppointments = [],
    prescriptions = [],
    medicalRecords = [],
    onRateAppointment,
}) => {
    const [appointmentSubFilter, setAppointmentSubFilter] = useState<
        'all' | 'completed' | 'missed' | 'cancelled'
    >('all');
    const [searchQuery, setSearchQuery] = useState('');

    const countCompleted =
        completedAppointments.length || pastAppointments.filter((a) => a.status === 'completed').length;
    const countMissed =
        missedAppointments.length || pastAppointments.filter((a) => a.status === 'no_show').length;
    const countCancelled =
        cancelledAppointments.length || pastAppointments.filter((a) => a.status === 'cancelled').length;

    const displayedAppointments = useMemo(() => {
        let base = pastAppointments;
        if (appointmentSubFilter === 'completed') {
            base =
                completedAppointments.length > 0
                    ? completedAppointments
                    : pastAppointments.filter((a) => a.status === 'completed');
        } else if (appointmentSubFilter === 'missed') {
            base =
                missedAppointments.length > 0
                    ? missedAppointments
                    : pastAppointments.filter((a) => a.status === 'no_show');
        } else if (appointmentSubFilter === 'cancelled') {
            base =
                cancelledAppointments.length > 0
                    ? cancelledAppointments
                    : pastAppointments.filter((a) => a.status === 'cancelled');
        }

        const q = searchQuery.trim().toLowerCase();
        if (!q) return base;

        return base.filter((a) => {
            const docName = (a.doctor?.user?.name || '').toLowerCase();
            const spec = (a.doctor?.specialty?.name_ar || '').toLowerCase();
            const fac = (a.facility?.name || a.doctor?.clinic?.name || '').toLowerCase();
            return docName.includes(q) || spec.includes(q) || fac.includes(q);
        });
    }, [
        appointmentSubFilter,
        searchQuery,
        pastAppointments,
        completedAppointments,
        missedAppointments,
        cancelledAppointments,
    ]);

    const {
        paginatedItems: paginatedAppointments,
        currentPage: apptPage,
        setCurrentPage: setApptPage,
        pageSize: apptPageSize,
        setPageSize: setApptPageSize,
        totalItems: totalAppts,
    } = usePagination(displayedAppointments, {
        initialPageSize: 6,
        resetDependencies: [appointmentSubFilter, searchQuery],
    });

    const {
        paginatedItems: paginatedPrescriptions,
        currentPage: rxPage,
        setCurrentPage: setRxPage,
        pageSize: rxPageSize,
        setPageSize: setRxPageSize,
        totalItems: totalRx,
    } = usePagination(prescriptions, {
        initialPageSize: 6,
    });

    return (
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Unified Top Navigation Tabs Bar */}
            <div className="px-4 sm:px-6 pt-4 border-b border-slate-100 bg-slate-50/40">
                <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar -mb-px">
                    <button
                        type="button"
                        onClick={() => onChangeTab('appointments')}
                        className={cn(
                            'px-4 py-3 text-xs sm:text-sm font-black font-[\'Cairo\'] border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer shrink-0',
                            activeTab === 'appointments'
                                ? 'border-[#005ab5] text-[#005ab5]'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        )}
                    >
                        <ClipboardList className="w-4 h-4 shrink-0" />
                        <span>سجل المواعيد السابقة</span>
                        <span
                            className={cn(
                                'px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold',
                                activeTab === 'appointments'
                                    ? 'bg-blue-50 text-[#005ab5]'
                                    : 'bg-slate-200/70 text-slate-600'
                            )}
                        >
                            {pastAppointments.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onChangeTab('prescriptions')}
                        className={cn(
                            'px-4 py-3 text-xs sm:text-sm font-black font-[\'Cairo\'] border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer shrink-0',
                            activeTab === 'prescriptions'
                                ? 'border-[#005ab5] text-[#005ab5]'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        )}
                    >
                        <Pill className="w-4 h-4 shrink-0" />
                        <span>الروشتات والوصفات الطبية</span>
                        <span
                            className={cn(
                                'px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold',
                                activeTab === 'prescriptions'
                                    ? 'bg-blue-50 text-[#005ab5]'
                                    : 'bg-slate-200/70 text-slate-600'
                            )}
                        >
                            {prescriptions.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onChangeTab('records')}
                        className={cn(
                            'px-4 py-3 text-xs sm:text-sm font-black font-[\'Cairo\'] border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer shrink-0',
                            activeTab === 'records'
                                ? 'border-[#005ab5] text-[#005ab5]'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        )}
                    >
                        <Microscope className="w-4 h-4 shrink-0" />
                        <span>التحاليل والتقارير</span>
                        <span
                            className={cn(
                                'px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold',
                                activeTab === 'records'
                                    ? 'bg-blue-50 text-[#005ab5]'
                                    : 'bg-slate-200/70 text-slate-600'
                            )}
                        >
                            {medicalRecords.length}
                        </span>
                    </button>
                </div>
            </div>

            {/* Tab 1: Past Appointments + Rating & Print Rx */}
            {activeTab === 'appointments' && (
                <div className="p-4 sm:p-6 space-y-4">
                    {/* Integrated Filter & Search Toolbar */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                            {[
                                { id: 'all' as const, label: 'الكل', count: pastAppointments.length },
                                { id: 'completed' as const, label: 'كشوفات مكتملة', count: countCompleted },
                                { id: 'missed' as const, label: 'لم تحضرها', count: countMissed },
                                { id: 'cancelled' as const, label: 'ملغاة', count: countCancelled },
                            ].map((filter) => {
                                const isActive = appointmentSubFilter === filter.id;
                                return (
                                    <button
                                        key={filter.id}
                                        type="button"
                                        onClick={() => setAppointmentSubFilter(filter.id)}
                                        className={cn(
                                            'px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border shrink-0',
                                            isActive
                                                ? 'bg-[#005ab5] text-white border-[#005ab5] shadow-2xs'
                                                : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
                                        )}
                                    >
                                        {filter.label} ({filter.count})
                                    </button>
                                );
                            })}
                        </div>

                        <div className="relative w-full md:w-64 shrink-0">
                            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="ابحث بالطبيب أو المنشأة..."
                                className="w-full h-9 pr-9 pl-3 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs font-medium text-slate-800 focus:border-[#005ab5] focus:outline-none transition-colors"
                            />
                        </div>
                    </div>

                    {/* Appointments List */}
                    {paginatedAppointments.length > 0 ? (
                        <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                            {paginatedAppointments.map((appt) => {
                                const isCompleted = appt.status === 'completed';
                                const isMissed = appt.status === 'no_show';
                                const isCancelled = appt.status === 'cancelled';
                                const prescriptionId = appt.prescription?.id;
                                const review = appt.review;
                                const doctorName = formatDoctorDisplayName(appt.doctor?.user?.name);
                                const facilityName =
                                    appt.facility?.name || appt.doctor?.clinic?.name || 'المنشأة الطبية';

                                return (
                                    <div
                                        key={appt.id}
                                        className="p-4 sm:p-5 bg-white hover:bg-slate-50/50 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                                    >
                                        {/* Doctor & Visit Info */}
                                        <div className="flex items-start gap-3.5 min-w-0">
                                            <DoctorMiniAvatar
                                                name={appt.doctor?.user?.name}
                                                avatar={appt.doctor?.user?.avatar}
                                            />
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h4 className="font-black text-slate-900 text-sm font-['Cairo'] truncate">
                                                        {doctorName}
                                                    </h4>
                                                    <span
                                                        className={cn(
                                                            'px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border inline-flex items-center gap-1 whitespace-nowrap',
                                                            isCompleted
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : isMissed
                                                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                  : isCancelled
                                                                    ? 'bg-red-50 text-red-700 border-red-200'
                                                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                                        )}
                                                    >
                                                        {isCompleted && <CheckCircle2 className="w-3 h-3" />}
                                                        {isMissed && <CalendarX2 className="w-3 h-3" />}
                                                        <span>
                                                            {isCompleted
                                                                ? 'كشف مكتمل'
                                                                : isMissed
                                                                  ? 'لم تحضر'
                                                                  : isCancelled
                                                                    ? 'ملغي'
                                                                    : appt.status}
                                                        </span>
                                                    </span>
                                                </div>

                                                <p className="text-xs text-[#005ab5] font-bold truncate">
                                                    {appt.doctor?.specialty?.name_ar}
                                                </p>

                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-medium">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                                        <span className="truncate">{facilityName}</span>
                                                    </span>
                                                    <span className="text-slate-300">•</span>
                                                    <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
                                                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                                                        <span>{formatArabicDate(appt.appointment_date)}</span>
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
                                                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                                        <span>{formatTimeArabic12h(appt.appointment_time)}</span>
                                                    </span>
                                                </div>

                                                {/* Submitted Review Preview */}
                                                {review && (
                                                    <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
                                                        <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                                                            {Array.from({ length: 5 }).map((_, i) => (
                                                                <Star
                                                                    key={i}
                                                                    className={cn(
                                                                        'w-3 h-3',
                                                                        i < review.rating
                                                                            ? 'fill-amber-400 text-amber-400'
                                                                            : 'text-slate-200'
                                                                    )}
                                                                />
                                                            ))}
                                                            <span className="text-slate-600 mr-1 font-mono">
                                                                ({review.rating}/5)
                                                            </span>
                                                        </span>
                                                        {review.comment && (
                                                            <span className="text-slate-500 truncate max-w-md">
                                                                «{review.comment}»
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Clean Contextual Actions */}
                                        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                                            {isCompleted && (
                                                <button
                                                    type="button"
                                                    onClick={() => onRateAppointment(appt)}
                                                    className={cn(
                                                        'px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer border whitespace-nowrap',
                                                        review
                                                            ? 'bg-amber-50/70 hover:bg-amber-100/80 text-amber-800 border-amber-200'
                                                            : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-2xs'
                                                    )}
                                                >
                                                    <Star
                                                        className={cn(
                                                            'w-3.5 h-3.5',
                                                            review
                                                                ? 'fill-amber-400 text-amber-500'
                                                                : 'fill-white text-white'
                                                        )}
                                                    />
                                                    <span>{review ? 'تعديل التقييم' : 'قيّم الطبيب'}</span>
                                                </button>
                                            )}

                                            {isCompleted && prescriptionId && (
                                                <a
                                                    href={`/prescriptions/${prescriptionId}/pdf`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 text-[#005ab5] border border-blue-200/80 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                                >
                                                    <Printer className="w-3.5 h-3.5 shrink-0" />
                                                    <span>عرض الروشتة (PDF)</span>
                                                </a>
                                            )}

                                            {(isMissed || isCancelled) && (
                                                <Link
                                                    href="/doctors"
                                                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#005ab5] border border-slate-200 hover:border-blue-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                                >
                                                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                                    <span>إعادة الحجز</span>
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                            <p className="text-sm font-bold text-slate-600 font-['Cairo']">
                                لا توجد مواعيد مطابقة لهذا التصنيف
                            </p>
                            <p className="text-xs text-slate-400">
                                جرّب تبديل الفلتر أعلاه أو احجز موعداً جديداً مع أحد أطبائنا.
                            </p>
                        </div>
                    )}

                    {displayedAppointments.length > 0 && (
                        <Pagination
                            currentPage={apptPage}
                            totalItems={totalAppts}
                            pageSize={apptPageSize}
                            onPageChange={setApptPage}
                            onPageSizeChange={setApptPageSize}
                            pageSizeOptions={[6, 12, 20]}
                        />
                    )}
                </div>
            )}

            {/* Tab 2: Prescriptions (Clean Structured Cards) */}
            {activeTab === 'prescriptions' && (
                <div className="p-4 sm:p-6 space-y-4">
                    {paginatedPrescriptions.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {paginatedPrescriptions.map((item) => {
                                const meds = Array.isArray(item.medications)
                                    ? item.medications.filter((m: any) =>
                                          typeof m === 'string'
                                              ? m.trim().length > 0
                                              : Boolean((m?.name || m?.medication_name || '').trim())
                                      )
                                    : [];
                                const doctorName = formatDoctorDisplayName(item.doctor?.user?.name);

                                return (
                                    <div
                                        key={item.id}
                                        className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-blue-200 hover:bg-white transition-all flex flex-col justify-between gap-4"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#005ab5] border border-blue-100 text-[11px] font-bold">
                                                    <FileText className="w-3.5 h-3.5" />
                                                    <span className="font-mono">{item.prescription_code || `#RX-${item.id}`}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-500 font-mono font-bold">
                                                    {formatArabicDate(item.created_at)}
                                                </span>
                                            </div>

                                            <div>
                                                <h4 className="font-black text-slate-900 text-sm font-['Cairo'] leading-snug">
                                                    {item.diagnosis || 'استشارة وفحص طبي معتمد'}
                                                </h4>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {doctorName}
                                                    {item.doctor?.specialty?.name_ar
                                                        ? ` • ${item.doctor.specialty.name_ar}`
                                                        : ''}
                                                </p>
                                            </div>

                                            {meds.length > 0 && (
                                                <div className="p-3 rounded-xl bg-white border border-slate-200/70 space-y-2">
                                                    <span className="text-[11px] font-black text-slate-600 block">
                                                        الأدوية الموصوفة ({meds.length})
                                                    </span>
                                                    <div className="space-y-1.5">
                                                        {meds.map((m: any, idx: number) => {
                                                            const name =
                                                                typeof m === 'string'
                                                                    ? m
                                                                    : m.name || m.medication_name;
                                                            const dose =
                                                                typeof m === 'string'
                                                                    ? ''
                                                                    : [m.dosage || m.dose, m.duration]
                                                                          .filter(Boolean)
                                                                          .join(' • ');
                                                            return (
                                                                <div
                                                                    key={idx}
                                                                    className="flex items-center justify-between gap-2 text-xs"
                                                                >
                                                                    <span className="font-bold text-slate-800 truncate">
                                                                        {idx + 1}. {name}
                                                                    </span>
                                                                    {dose && (
                                                                        <span className="text-[11px] text-slate-500 shrink-0">
                                                                            {dose}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>معتمدة إلكترونياً</span>
                                            </span>
                                            <a
                                                href={`/prescriptions/${item.id}/pdf`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-3.5 py-2 rounded-xl bg-[#005ab5] hover:bg-[#00458e] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                                            >
                                                <Printer className="w-3.5 h-3.5" />
                                                <span>عرض وطباعة PDF</span>
                                            </a>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
                            لا توجد روشتات أو وصفات طبية صادرة لحسابك حتى الآن.
                        </div>
                    )}

                    {prescriptions.length > 0 && (
                        <Pagination
                            currentPage={rxPage}
                            totalItems={totalRx}
                            pageSize={rxPageSize}
                            onPageChange={setRxPage}
                            onPageSizeChange={setRxPageSize}
                            pageSizeOptions={[6, 12, 24]}
                        />
                    )}
                </div>
            )}

            {/* Tab 3: Medical Records */}
            {activeTab === 'records' && (
                <div className="p-4 sm:p-6 space-y-3">
                    {medicalRecords.length > 0 ? (
                        <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                            {medicalRecords.map((rec) => (
                                <div
                                    key={rec.id}
                                    className="p-4 sm:p-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                                            <Microscope className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-black text-slate-900 text-sm font-['Cairo'] truncate">
                                                {rec.title}
                                            </h4>
                                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                                                {rec.record_type} •{' '}
                                                {formatDoctorDisplayName(rec.doctor?.user?.name)}
                                            </p>
                                            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                                                {formatArabicDate(rec.record_date)}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold self-start sm:self-center shrink-0">
                                        تمت المعاينة والاعتماد
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
                            لا توجد تحاليل مخبرية أو تقارير أشعة مرفوعة في ملفك حتى الآن.
                        </div>
                    )}
                </div>
            )}
        </section>
    );
});
PatientRecordsTabs.displayName = 'PatientRecordsTabs';

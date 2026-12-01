import React, { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';
import {
    Calendar,
    Plus,
    Edit3,
    Trash2,
    Copy,
    Clock,
    ToggleRight,
    ToggleLeft,
    Sun,
    Moon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { WEEK_DAYS_AR, type DoctorScheduleShift } from './types';
import { ScheduleShiftModal } from './schedule-shift-modal';
import { CopyDayModal } from './copy-day-modal';

interface WeeklyScheduleManagerProps {
    schedules: DoctorScheduleShift[];
    defaultSlotDuration?: number;
}

export const WeeklyScheduleManager: React.FC<WeeklyScheduleManagerProps> = React.memo(({
    schedules,
    defaultSlotDuration = 20,
}) => {
    const [shiftModalOpen, setShiftModalOpen] = useState(false);
    const [editingShift, setEditingShift] = useState<DoctorScheduleShift | null>(null);
    const [modalDefaultDay, setModalDefaultDay] = useState<number>(0);
    const [copySourceDay, setCopySourceDay] = useState<number | null>(null);
    const [busyShiftId, setBusyShiftId] = useState<number | null>(null);

    const shiftsByDay = useMemo(() => {
        const map = new Map<number, DoctorScheduleShift[]>();
        for (const day of WEEK_DAYS_AR) {
            map.set(day.value, []);
        }
        for (const shift of schedules) {
            const list = map.get(shift.day_of_week) || [];
            list.push(shift);
            map.set(shift.day_of_week, list);
        }
        return map;
    }, [schedules]);

    const activeDaysCount = useMemo(() => {
        let count = 0;
        for (const [, list] of shiftsByDay.entries()) {
            if (list.some((s) => s.is_active)) count++;
        }
        return count;
    }, [shiftsByDay]);

    const totalWeeklySlots = useMemo(
        () => schedules.filter((s) => s.is_active).reduce((acc, s) => acc + s.slots_count, 0),
        [schedules]
    );

    const openAddModal = (dayOfWeek = 0) => {
        setEditingShift(null);
        setModalDefaultDay(dayOfWeek);
        setShiftModalOpen(true);
    };

    const openEditModal = (shift: DoctorScheduleShift) => {
        setEditingShift(shift);
        setModalDefaultDay(shift.day_of_week);
        setShiftModalOpen(true);
    };

    const handleToggleShift = (shift: DoctorScheduleShift) => {
        setBusyShiftId(shift.id);
        router.post(
            `/doctor/schedule/shifts/${shift.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyShiftId(null),
            }
        );
    };

    const handleDeleteShift = (shift: DoctorScheduleShift) => {
        if (!window.confirm(`هل تريد حذف فترة (${shift.start_formatted} – ${shift.end_formatted}) من يوم ${shift.day_name}؟`)) {
            return;
        }
        setBusyShiftId(shift.id);
        router.delete(`/doctor/schedule/shifts/${shift.id}`, {
            preserveScroll: true,
            onFinish: () => setBusyShiftId(null),
        });
    };

    return (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
            {/* Header & Primary Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                    <h3 className="font-black text-base text-slate-900 font-['Cairo'] flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-[#005ab5]" />
                        <span>جدول أوقات العمل والمواعيد المتاحة</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        أضف أو عدّل فترات عملك لكل يوم — تنعكس المواعيد تلقائياً وفوراً في صفحة الحجز للمرضى
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-[#005ab5] border border-blue-100 text-xs font-bold whitespace-nowrap">
                        {activeDaysCount} أيام عمل • {totalWeeklySlots} موعد أسبوعياً
                    </span>
                    <button
                        type="button"
                        onClick={() => openAddModal(0)}
                        className="px-4 py-2 rounded-xl bg-[#005ab5] hover:bg-[#00458e] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>إضافة فترة عمل</span>
                    </button>
                </div>
            </div>

            {/* 7-Day Interactive Rows */}
            <div className="divide-y divide-slate-100">
                {WEEK_DAYS_AR.map((day) => {
                    const dayShifts = shiftsByDay.get(day.value) || [];
                    const hasActiveShift = dayShifts.some((s) => s.is_active);

                    return (
                        <div
                            key={day.value}
                            className="py-4 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-start justify-between gap-3"
                        >
                            {/* Day Name + Status Dot */}
                            <div className="flex items-center justify-between md:justify-start gap-3 md:w-36 shrink-0 pt-1">
                                <div className="flex items-center gap-2.5">
                                    <span
                                        className={cn(
                                            'w-2.5 h-2.5 rounded-full shrink-0',
                                            hasActiveShift ? 'bg-emerald-500' : 'bg-slate-300'
                                        )}
                                    />
                                    <span className="font-black text-sm text-slate-900 font-['Cairo']">
                                        {day.label}
                                    </span>
                                </div>

                                <div className="flex md:hidden items-center gap-1.5">
                                    {dayShifts.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setCopySourceDay(day.value)}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#005ab5] hover:bg-blue-50 transition-colors cursor-pointer"
                                            title="نسخ لأيام أخرى"
                                        >
                                            <Copy className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => openAddModal(day.value)}
                                        className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#005ab5] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Plus className="w-3 h-3" />
                                        <span>إضافة</span>
                                    </button>
                                </div>
                            </div>

            {/* Shifts List or Day Off Badge */}
            <div className="flex-1 min-w-0 space-y-2">
                {dayShifts.length === 0 ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs">
                        <span className="font-bold text-slate-400">
                            إجازة أسبوعية (لا توجد مواعيد متاحة للحجز)
                        </span>
                        <button
                            type="button"
                            onClick={() => openAddModal(day.value)}
                            className="text-[11.5px] font-bold text-[#005ab5] hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto"
                        >
                            + إضافة مواعيد لهذا اليوم
                        </button>
                    </div>
                ) : (
                    dayShifts.map((shift) => {
                        const isBusy = busyShiftId === shift.id;
                        const isMorning = shift.period_label === 'الفترة الصباحية';

                        return (
                            <div
                                key={shift.id}
                                className={cn(
                                    'p-3 sm:p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all',
                                    shift.is_active
                                        ? 'bg-emerald-50/35 border-emerald-200/80'
                                        : 'bg-slate-50 border-slate-200 opacity-75'
                                )}
                            >
                                <div className="flex flex-col gap-2 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="inline-flex items-center gap-1.5 font-mono font-black text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 whitespace-nowrap">
                                            {isMorning ? (
                                                <Sun className="w-3.5 h-3.5 text-amber-500" />
                                            ) : (
                                                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                                            )}
                                            <span>
                                                {shift.start_formatted} – {shift.end_formatted}
                                            </span>
                                        </span>

                                        <span
                                            className={cn(
                                                'px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap',
                                                shift.is_active
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-slate-200 text-slate-600'
                                            )}
                                        >
                                            {shift.is_active ? 'مفعّل' : 'موقوف مؤقتاً'}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-[#005ab5]" />
                                            <span>كل {shift.slot_duration_minutes} د</span>
                                        </span>
                                        <span className="text-slate-300">•</span>
                                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10.5px] text-slate-700 whitespace-nowrap">
                                            {shift.slots_count} موعد متاح
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleToggleShift(shift)}
                                        className="h-9 w-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                                        title={shift.is_active ? 'إيقاف الفترة مؤقتاً' : 'تفعيل الفترة'}
                                    >
                                        {shift.is_active ? (
                                            <ToggleRight className="w-4.5 h-4.5 text-emerald-600" />
                                        ) : (
                                            <ToggleLeft className="w-4.5 h-4.5 text-slate-400" />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => openEditModal(shift)}
                                        className="h-9 w-9 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-600 hover:text-[#005ab5] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                                        title="تعديل الفترة"
                                    >
                                        <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleDeleteShift(shift)}
                                        className="h-9 w-9 rounded-xl bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-500 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                                        title="حذف الفترة"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

                            {/* Desktop Row Quick Actions */}
                            <div className="hidden md:flex items-center gap-1.5 shrink-0 pt-1">
                                {dayShifts.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setCopySourceDay(day.value)}
                                        className="p-2 rounded-xl text-slate-500 hover:text-[#005ab5] hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors cursor-pointer"
                                        title={`نسخ مواعيد ${day.label} لأيام أخرى`}
                                    >
                                        <Copy className="w-4 h-4" />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => openAddModal(day.value)}
                                    className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#005ab5] border border-slate-200 hover:border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                                    title={`إضافة فترة ليوم ${day.label}`}
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>فترة</span>
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <ScheduleShiftModal
                isOpen={shiftModalOpen}
                onClose={() => setShiftModalOpen(false)}
                editingShift={editingShift}
                defaultDayOfWeek={modalDefaultDay}
                defaultSlotDuration={defaultSlotDuration}
            />

            <CopyDayModal sourceDay={copySourceDay} onClose={() => setCopySourceDay(null)} />
        </div>
    );
});
WeeklyScheduleManager.displayName = 'WeeklyScheduleManager';

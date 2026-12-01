import React, { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { Calendar, Clock, Save, Sparkles, Users } from 'lucide-react';
import { Modal, ModalFooter } from '@/components/common';
import { cn } from '@/lib/utils';
import {
    WEEK_DAYS_AR,
    SHIFT_PRESETS,
    SLOT_DURATION_OPTIONS,
    calculateSlotsCount,
    type DoctorScheduleShift,
} from './types';

interface ScheduleShiftModalProps {
    isOpen: boolean;
    onClose: () => void;
    editingShift: DoctorScheduleShift | null;
    defaultDayOfWeek?: number;
    defaultSlotDuration?: number;
}

type ScheduleShiftFormData = {
    day_of_week: number;
    start_time: string;
    end_time: string;
    slot_duration_minutes: number;
    max_daily_patients: number;
    is_active: boolean;
};

export const ScheduleShiftModal: React.FC<ScheduleShiftModalProps> = React.memo(({
    isOpen,
    onClose,
    editingShift,
    defaultDayOfWeek = 0,
    defaultSlotDuration = 20,
}) => {
    const isEdit = Boolean(editingShift);

    const { data, setData, post, put, processing, errors, clearErrors } = useForm<ScheduleShiftFormData>({
        day_of_week: defaultDayOfWeek,
        start_time: '16:00',
        end_time: '22:00',
        slot_duration_minutes: defaultSlotDuration,
        max_daily_patients: 20,
        is_active: true,
    });

    useEffect(() => {
        if (!isOpen) return;
        clearErrors();

        if (editingShift) {
            setData({
                day_of_week: editingShift.day_of_week,
                start_time: editingShift.start_time,
                end_time: editingShift.end_time,
                slot_duration_minutes: editingShift.slot_duration_minutes,
                max_daily_patients: editingShift.max_daily_patients,
                is_active: editingShift.is_active,
            });
        } else {
            setData({
                day_of_week: defaultDayOfWeek,
                start_time: '16:00',
                end_time: '22:00',
                slot_duration_minutes: defaultSlotDuration || 20,
                max_daily_patients: 20,
                is_active: true,
            });
        }
    }, [isOpen, editingShift, defaultDayOfWeek, defaultSlotDuration]);

    const previewSlotsCount = useMemo(
        () => calculateSlotsCount(data.start_time, data.end_time, Number(data.slot_duration_minutes)),
        [data.start_time, data.end_time, data.slot_duration_minutes]
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (editingShift) {
            put(`/doctor/schedule/shifts/${editingShift.id}`, options);
        } else {
            post('/doctor/schedule/shifts', options);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? 'تعديل فترة العمل والمواعيد المتاحة' : 'إضافة فترة عمل ومواعيد متاحة'}
            description="حدّد اليوم، ساعات الدوام، ومدة كل موعد ليظهر مباشرةً للمرضى عند الحجز"
            maxWidth="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-5 font-['Tajawal']" dir="rtl">
                {/* Day of Week Selector */}
                <div className="space-y-2">
                    <label className="text-xs font-black text-slate-800 flex items-center gap-1.5 font-['Cairo']">
                        <Calendar className="w-4 h-4 text-[#005ab5]" />
                        <span>اختر اليوم</span>
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                        {WEEK_DAYS_AR.map((day) => {
                            const active = Number(data.day_of_week) === day.value;
                            return (
                                <button
                                    key={day.value}
                                    type="button"
                                    onClick={() => setData('day_of_week', day.value)}
                                    className={cn(
                                        'py-2 px-1 rounded-xl text-xs font-bold border transition-all cursor-pointer select-none',
                                        active
                                            ? 'bg-[#005ab5] text-white border-[#005ab5] shadow-xs'
                                            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
                                    )}
                                >
                                    {day.label}
                                </button>
                            );
                        })}
                    </div>
                    {errors.day_of_week && (
                        <p className="text-xs text-red-600 font-bold">{errors.day_of_week}</p>
                    )}
                </div>

                {/* Quick Time Presets */}
                <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>قوالب فترات جاهزة (نقرة واحدة):</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {SHIFT_PRESETS.map((preset) => {
                            const isSelected = data.start_time === preset.start && data.end_time === preset.end;
                            return (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => {
                                        setData((prev) => ({
                                            ...prev,
                                            start_time: preset.start,
                                            end_time: preset.end,
                                        }));
                                    }}
                                    className={cn(
                                        'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer',
                                        isSelected
                                            ? 'bg-blue-50 text-[#005ab5] border-[#005ab5]'
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50/40'
                                    )}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Start & End Times */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700 font-['Cairo']">
                            بداية الفترة <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="time"
                            required
                            value={data.start_time}
                            onChange={(e) => setData('start_time', e.target.value)}
                            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono font-bold text-slate-900 focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 outline-none"
                        />
                        {errors.start_time && (
                            <p className="text-xs text-red-600 font-bold">{errors.start_time}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700 font-['Cairo']">
                            نهاية الفترة <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="time"
                            required
                            value={data.end_time}
                            onChange={(e) => setData('end_time', e.target.value)}
                            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono font-bold text-slate-900 focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 outline-none"
                        />
                        {errors.end_time && (
                            <p className="text-xs text-red-600 font-bold">{errors.end_time}</p>
                        )}
                    </div>
                </div>

                {/* Slot Duration + Max Patients */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700 font-['Cairo'] flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#005ab5]" />
                            <span>الفاصل الزمني بين المواعيد (دقيقة)</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                            {SLOT_DURATION_OPTIONS.map((mins) => (
                                <button
                                    key={mins}
                                    type="button"
                                    onClick={() => setData('slot_duration_minutes', mins)}
                                    className={cn(
                                        'flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer font-mono',
                                        Number(data.slot_duration_minutes) === mins
                                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                            : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                                    )}
                                >
                                    {mins} د
                                </button>
                            ))}
                        </div>
                        {errors.slot_duration_minutes && (
                            <p className="text-xs text-red-600 font-bold">{errors.slot_duration_minutes}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700 font-['Cairo'] flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#005ab5]" />
                            <span>الحد الأقصى للمرضى بالفترة</span>
                        </label>
                        <input
                            type="number"
                            min={1}
                            max={200}
                            required
                            value={data.max_daily_patients}
                            onChange={(e) => setData('max_daily_patients', Number(e.target.value))}
                            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono font-bold text-slate-900 focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 outline-none"
                        />
                        {errors.max_daily_patients && (
                            <p className="text-xs text-red-600 font-bold">{errors.max_daily_patients}</p>
                        )}
                    </div>
                </div>

                {/* Live Slots Preview Banner */}
                <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 flex items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-slate-700">
                        {previewSlotsCount > 0
                            ? `سيتم توليد ${previewSlotsCount} موعداً متاحاً للحجز للمرضى في هذه الفترة`
                            : 'يرجى التأكد من أن وقت النهاية بعد وقت البداية'}
                    </span>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none shrink-0">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="font-bold text-emerald-800">مفعّل للحجز</span>
                    </label>
                </div>

                <ModalFooter
                    onCancel={onClose}
                    loading={processing}
                    loadingText="جارٍ الحفظ..."
                    submitText={isEdit ? 'حفظ التعديلات' : 'إضافة الفترة وتفعيل المواعيد'}
                    submitVariant="primary"
                    submitIcon={<Save className="w-4 h-4" />}
                />
            </form>
        </Modal>
    );
});
ScheduleShiftModal.displayName = 'ScheduleShiftModal';

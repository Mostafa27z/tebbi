import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { Copy, Check } from 'lucide-react';
import { Modal, ModalFooter } from '@/components/common';
import { cn } from '@/lib/utils';
import { WEEK_DAYS_AR } from './types';

interface CopyDayModalProps {
    sourceDay: number | null;
    onClose: () => void;
}

export const CopyDayModal: React.FC<CopyDayModalProps> = React.memo(({ sourceDay, onClose }) => {
    const [selectedDays, setSelectedDays] = useState<number[]>([]);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (sourceDay !== null) {
            setSelectedDays([]);
            setSubmitting(false);
        }
    }, [sourceDay]);

    if (sourceDay === null) return null;

    const sourceLabel = WEEK_DAYS_AR.find((d) => d.value === sourceDay)?.label ?? '';

    const toggleDay = (dayVal: number) => {
        setSelectedDays((prev) =>
            prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
        );
    };

    const selectWorkWeek = () => {
        setSelectedDays([0, 1, 2, 3, 4].filter((d) => d !== sourceDay));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedDays.length === 0) return;

        setSubmitting(true);
        router.post(
            '/doctor/schedule/copy-day',
            {
                source_day: sourceDay,
                target_days: selectedDays,
            },
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <Modal
            isOpen={sourceDay !== null}
            onClose={onClose}
            title={`نسخ مواعيد يوم (${sourceLabel}) إلى أيام أخرى`}
            description="سيتم استبدال فترات العمل في الأيام المختارة بنفس فترات هذا اليوم"
            maxWidth="md"
        >
            <form onSubmit={handleSubmit} className="space-y-5 font-['Tajawal']" dir="rtl">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">اختر الأيام المستهدفة:</span>
                    <button
                        type="button"
                        onClick={selectWorkWeek}
                        className="text-[11px] font-bold text-[#005ab5] hover:underline cursor-pointer"
                    >
                        تحديد أيام الأسبوع (الأحد – الخميس)
                    </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {WEEK_DAYS_AR.filter((d) => d.value !== sourceDay).map((day) => {
                        const checked = selectedDays.includes(day.value);
                        return (
                            <button
                                key={day.value}
                                type="button"
                                onClick={() => toggleDay(day.value)}
                                className={cn(
                                    'px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer select-none',
                                    checked
                                        ? 'bg-blue-50 border-[#005ab5] text-[#005ab5]'
                                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                )}
                            >
                                <span>{day.label}</span>
                                <span
                                    className={cn(
                                        'w-4 h-4 rounded-full flex items-center justify-center border',
                                        checked
                                            ? 'bg-[#005ab5] border-[#005ab5] text-white'
                                            : 'border-slate-300 text-transparent'
                                    )}
                                >
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                            </button>
                        );
                    })}
                </div>

                <ModalFooter
                    onCancel={onClose}
                    loading={submitting}
                    disabled={selectedDays.length === 0}
                    loadingText="جارٍ النسخ..."
                    submitText={`نسخ إلى (${selectedDays.length}) يوم`}
                    submitVariant="primary"
                    submitIcon={<Copy className="w-4 h-4" />}
                />
            </form>
        </Modal>
    );
});
CopyDayModal.displayName = 'CopyDayModal';

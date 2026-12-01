import React from 'react';
import {
    Calendar,
    Clock,
    Building2,
    MessageCircle,
    CheckCircle2,
    ClipboardList,
    Hourglass,
    AlertTriangle,
    Pencil,
    ShieldCheck,
} from 'lucide-react';
import { cn, formatDurationArabic, minutesToArabicTime, timeToMinutes } from '@/lib/utils';
import { Doctor, type SlotAvailabilityStatus } from './types';
import type { BookingStep } from './booking-stepper';

interface BookingSummarySidebarProps {
    doctor: Doctor;
    selectedDayLabel: string;
    selectedTimeSlot: string;
    selectedServiceName: string;
    selectedDurationMinutes: number;
    slotStatus?: SlotAvailabilityStatus;
    slotBookedCount?: number;
    fee: number;
    totalAmount: number;
    isInsurance: boolean;
    currentStep?: BookingStep;
    onJumpToStep?: (step: BookingStep) => void;
    className?: string;
}

const formatPrice = (amount: number): string =>
    Number.isInteger(amount) ? String(amount) : amount.toFixed(2);

export const BookingSummarySidebar: React.FC<BookingSummarySidebarProps> = React.memo(({
    doctor,
    selectedDayLabel,
    selectedTimeSlot,
    selectedServiceName,
    selectedDurationMinutes,
    slotStatus = 'available',
    slotBookedCount = 0,
    totalAmount,
    isInsurance,
    currentStep,
    onJumpToStep,
    className,
}) => {
    const endTimeSlot = selectedTimeSlot
        ? minutesToArabicTime(timeToMinutes(selectedTimeSlot) + selectedDurationMinutes)
        : null;
    const isWaitlist = slotStatus === 'waitlist';

    return (
        <aside className={cn('lg:sticky lg:top-0', className)}>
            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/90 p-5 space-y-4">
                {/* Title + Status Pill */}
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                    <h4 className="text-sm font-black text-slate-900 font-['Cairo']">
                        ملخص الحجز
                    </h4>
                    {isWaitlist ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>قائمة انتظار</span>
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>تأكيد فوري</span>
                        </span>
                    )}
                </div>

                {/* Clean Scannable Details List */}
                <div className="space-y-3 text-xs">
                    {/* Service */}
                    <div className="flex items-start justify-between gap-3">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium shrink-0">
                            <ClipboardList className="w-3.5 h-3.5 text-[#005ab5]" />
                            <span>نوع الكشف</span>
                        </span>
                        <div className="text-left min-w-0">
                            <span className="font-bold text-slate-900 font-['Cairo'] block leading-snug">
                                {selectedServiceName}
                            </span>
                            {onJumpToStep && currentStep !== 1 && (
                                <button
                                    type="button"
                                    onClick={() => onJumpToStep(1)}
                                    className="text-[11px] font-bold text-[#005ab5] hover:underline inline-flex items-center gap-0.5 mt-0.5 cursor-pointer"
                                >
                                    <Pencil className="w-2.5 h-2.5" />
                                    <span>تغيير</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Duration */}
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium shrink-0">
                            <Hourglass className="w-3.5 h-3.5 text-[#005ab5]" />
                            <span>مدة الجلسة</span>
                        </span>
                        <span className="font-bold text-slate-800 whitespace-nowrap">
                            {formatDurationArabic(selectedDurationMinutes)}
                        </span>
                    </div>

                    {/* Date */}
                    <div className="flex items-start justify-between gap-3 pt-2 border-t border-slate-200/70">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium shrink-0">
                            <Calendar className="w-3.5 h-3.5 text-[#005ab5]" />
                            <span>التاريخ</span>
                        </span>
                        <div className="text-left min-w-0">
                            <span className="font-bold text-slate-900 font-['Cairo'] block leading-snug">
                                {selectedDayLabel}
                            </span>
                            {onJumpToStep && currentStep !== 2 && (
                                <button
                                    type="button"
                                    onClick={() => onJumpToStep(2)}
                                    className="text-[11px] font-bold text-[#005ab5] hover:underline inline-flex items-center gap-0.5 mt-0.5 cursor-pointer"
                                >
                                    <Pencil className="w-2.5 h-2.5" />
                                    <span>تعديل الموعد</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Time Slot */}
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium shrink-0">
                            <Clock className="w-3.5 h-3.5 text-[#005ab5]" />
                            <span>الوقت</span>
                        </span>
                        <span className="font-mono font-bold text-[#005ab5] bg-white px-2.5 py-1 rounded-lg border border-blue-200/80 whitespace-nowrap text-[11.5px]">
                            {selectedTimeSlot
                                ? endTimeSlot
                                    ? `${selectedTimeSlot} – ${endTimeSlot}`
                                    : selectedTimeSlot
                                : 'غير محدد'}
                        </span>
                    </div>

                    {/* Facility */}
                    <div className="flex items-start justify-between gap-3 pt-2 border-t border-slate-200/70">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium shrink-0">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>المنشأة</span>
                        </span>
                        <span className="font-bold text-slate-800 text-left leading-snug">
                            {doctor.clinic.name}
                        </span>
                    </div>

                    {isWaitlist && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900 flex items-start gap-1.5 leading-snug">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>يوجد ({slotBookedCount}) حجز بنفس الوقت — سيتم التأكيد معك قريباً</span>
                        </div>
                    )}
                </div>

                {/* Clean Final Price (NO VAT) */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <span className="block text-xs font-black text-slate-900 font-['Cairo']">
                            الإجمالي المستحق
                        </span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">
                            {isInsurance ? 'مغطى بالتأمين الطبي' : 'الدفع عند الحضور بالعيادة'}
                        </span>
                    </div>
                    <div className="text-left shrink-0">
                        {isInsurance ? (
                            <span className="inline-flex items-center gap-1 font-black text-base text-emerald-600 font-['Cairo'] whitespace-nowrap">
                                <ShieldCheck className="w-4 h-4" />
                                <span>0 ر.س</span>
                            </span>
                        ) : (
                            <span className="font-black text-xl text-[#005ab5] font-['Cairo'] whitespace-nowrap">
                                {formatPrice(totalAmount)} ر.س
                            </span>
                        )}
                    </div>
                </div>

                {/* Single Compact Reassurance Strip */}
                <div className="flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed px-1">
                    <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                        تذكرة التتبع الحي تصلك فوراً على الواتساب، مع إمكانية التعديل أو الإلغاء مجاناً قبل الموعد بساعة.
                    </span>
                </div>
            </div>
        </aside>
    );
});
BookingSummarySidebar.displayName = 'BookingSummarySidebar';

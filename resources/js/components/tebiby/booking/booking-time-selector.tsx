import React from 'react';
import {
    Sun,
    Moon,
    Check,
    Clock,
    AlertCircle,
    Loader2,
    CheckCircle2,
    Ban,
    CalendarOff,
    Hourglass,
} from 'lucide-react';
import { cn, formatDurationArabic, minutesToArabicTime, timeToMinutes } from '@/lib/utils';
import { MORNING_SLOTS, EVENING_SLOTS, BookedInterval, getSlotAvailability } from './types';

interface BookingTimeSelectorProps {
    stepNumber?: number;
    badgeIcon?: React.ReactNode;
    selectedTimeSlot: string;
    onSelectTime: (slot: string) => void;
    timePeriod: 'all' | 'morning' | 'evening';
    setTimePeriod: (period: 'all' | 'morning' | 'evening') => void;
    selectedDurationMinutes: number;
    bookedIntervals: BookedInterval[];
    morningSlots?: string[];
    eveningSlots?: string[];
    isDayOff?: boolean;
    autoConfirmLimit: number;
    waitlistLimit: number;
    loadingSlots?: boolean;
    error?: string;
}

export const BookingTimeSelector: React.FC<BookingTimeSelectorProps> = React.memo(({
    selectedTimeSlot,
    onSelectTime,
    timePeriod,
    setTimePeriod,
    selectedDurationMinutes,
    bookedIntervals,
    morningSlots = MORNING_SLOTS,
    eveningSlots = EVENING_SLOTS,
    isDayOff = false,
    autoConfirmLimit,
    waitlistLimit,
    loadingSlots = false,
    error,
}) => {
    const startMinutes = selectedTimeSlot ? timeToMinutes(selectedTimeSlot) : null;
    const endTimeFormatted =
        startMinutes !== null ? minutesToArabicTime(startMinutes + selectedDurationMinutes) : null;

    const hasBothPeriods = morningSlots.length > 0 && eveningSlots.length > 0;
    const visibleMorning = (timePeriod === 'all' || timePeriod === 'morning') && morningSlots.length > 0;
    const visibleEvening = (timePeriod === 'all' || timePeriod === 'evening') && eveningSlots.length > 0;

    const visibleSlots = [
        ...(visibleMorning ? morningSlots : []),
        ...(visibleEvening ? eveningSlots : []),
    ];

    const hasAnyBookable = visibleSlots.some(
        (slot) =>
            getSlotAvailability(
                slot,
                selectedDurationMinutes,
                bookedIntervals,
                autoConfirmLimit,
                waitlistLimit
            ).status !== 'full'
    );

    const selectedInfo = selectedTimeSlot
        ? getSlotAvailability(
              selectedTimeSlot,
              selectedDurationMinutes,
              bookedIntervals,
              autoConfirmLimit,
              waitlistLimit
          )
        : null;

    const renderSlotButton = (slot: string) => {
        const info = getSlotAvailability(
            slot,
            selectedDurationMinutes,
            bookedIntervals,
            autoConfirmLimit,
            waitlistLimit
        );
        const isFull = info.status === 'full';
        const isWaitlist = info.status === 'waitlist';
        const isSelected = !isFull && selectedTimeSlot === slot;

        return (
            <button
                key={slot}
                type="button"
                disabled={isFull}
                onClick={() => onSelectTime(slot)}
                title={
                    isFull
                        ? `محجوز بالكامل (${info.bookedCount}/${info.totalCapacity})`
                        : isWaitlist
                          ? `قائمة انتظار — يوجد ${info.bookedCount} حجز في نفس الوقت`
                          : `متاح للتأكيد الفوري (${slot})`
                }
                className={cn(
                    'relative py-2.5 px-2 rounded-xl border transition-all duration-150 select-none flex flex-col items-center justify-center min-h-[46px]',
                    isFull
                        ? 'bg-slate-100/80 border-slate-200/80 text-slate-400 cursor-not-allowed'
                        : isWaitlist
                          ? isSelected
                              ? 'bg-amber-500 border-amber-600 text-white shadow-sm shadow-amber-500/20 cursor-pointer'
                              : 'bg-amber-50/70 hover:bg-amber-100/80 border-amber-300/90 text-amber-900 cursor-pointer'
                          : isSelected
                            ? 'bg-[#005ab5] border-[#005ab5] text-white shadow-sm shadow-blue-500/20 cursor-pointer'
                            : 'bg-white border-slate-200/90 hover:border-[#005ab5] hover:bg-blue-50/40 text-slate-800 cursor-pointer'
                )}
            >
                <div className="flex items-center justify-center gap-1.5 font-mono text-xs sm:text-[13px] font-bold leading-none whitespace-nowrap">
                    {isSelected ? (
                        <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />
                    ) : !isFull && !isWaitlist ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    ) : null}
                    <span className={cn(isFull && 'line-through')}>{slot}</span>
                </div>

                {/* Only label exceptions or partial remaining capacity to keep the grid calm and scannable */}
                {isFull && (
                    <span className="text-[10px] font-['Tajawal'] font-bold text-slate-400 mt-0.5 leading-none">
                        محجوز
                    </span>
                )}

                {isWaitlist && (
                    <span
                        className={cn(
                            "text-[10px] font-['Tajawal'] font-bold mt-0.5 leading-none",
                            isSelected ? 'text-amber-50' : 'text-amber-700'
                        )}
                    >
                        قائمة انتظار
                    </span>
                )}

                {!isFull && !isWaitlist && info.bookedCount > 0 && (
                    <span
                        className={cn(
                            "text-[10px] font-['Tajawal'] font-semibold mt-0.5 leading-none",
                            isSelected ? 'text-blue-100' : 'text-emerald-700'
                        )}
                    >
                        متبقي {info.remainingAutoConfirm}
                    </span>
                )}
            </button>
        );
    };

    return (
        <section className="pt-4 border-t border-slate-100 space-y-4">
            {/* Section Header + Smart Period Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo']">
                        اختر وقت الكشف
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#005ab5]" />
                        <span>{formatDurationArabic(selectedDurationMinutes)}</span>
                    </span>
                    {loadingSlots && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#005ab5]">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>جاري التحديث...</span>
                        </span>
                    )}
                </div>

                {/* Only show period filter when doctor has both morning and evening shifts */}
                {!isDayOff && hasBothPeriods && (
                    <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 text-[11.5px] font-bold self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={() => setTimePeriod('all')}
                            className={cn(
                                'px-3 py-1 rounded-lg transition-all cursor-pointer select-none whitespace-nowrap',
                                timePeriod === 'all'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            )}
                        >
                            الكل
                        </button>
                        <button
                            type="button"
                            onClick={() => setTimePeriod('morning')}
                            className={cn(
                                'px-3 py-1 rounded-lg transition-all inline-flex items-center gap-1 cursor-pointer select-none whitespace-nowrap',
                                timePeriod === 'morning'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            )}
                        >
                            <Sun className="w-3 h-3 text-amber-500" />
                            <span>صباحاً ({morningSlots.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setTimePeriod('evening')}
                            className={cn(
                                'px-3 py-1 rounded-lg transition-all inline-flex items-center gap-1 cursor-pointer select-none whitespace-nowrap',
                                timePeriod === 'evening'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            )}
                        >
                            <Moon className="w-3 h-3 text-indigo-500" />
                            <span>مساءً ({eveningSlots.length})</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Single Unified Selected-Slot Summary Strip (Replaces 3 Repetitive Banners) */}
            {!isDayOff && selectedInfo && selectedTimeSlot && endTimeFormatted && (
                <div
                    className={cn(
                        'px-3.5 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs',
                        selectedInfo.status === 'waitlist'
                            ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                            : 'bg-emerald-50/70 border-emerald-200/80 text-emerald-950'
                    )}
                >
                    <div className="flex items-center gap-2 font-bold min-w-0">
                        {selectedInfo.status === 'waitlist' ? (
                            <Hourglass className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span className="font-mono font-black whitespace-nowrap">
                            {selectedTimeSlot} – {endTimeFormatted}
                        </span>
                    </div>

                    <span
                        className={cn(
                            'text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap',
                            selectedInfo.status === 'waitlist'
                                ? 'bg-amber-100/90 text-amber-900'
                                : 'bg-white text-emerald-700 border border-emerald-200/70'
                        )}
                    >
                        {selectedInfo.status === 'waitlist'
                            ? `قائمة انتظار (${selectedInfo.bookedCount} حجز) • يتطلب تأكيد`
                            : 'تأكيد فوري مباشر'}
                    </span>
                </div>
            )}

            {/* Day Off Clean Empty State */}
            {!loadingSlots && isDayOff && (
                <div className="py-8 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center flex flex-col items-center justify-center gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
                        <CalendarOff className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-black text-slate-800 font-['Cairo']">
                        الطبيب في إجازة في هذا اليوم
                    </p>
                    <p className="text-xs text-slate-500 max-w-sm">
                        لا توجد فترات عمل مفعّلة لهذا اليوم — يرجى اختيار يوم آخر من الشريط أعلاه.
                    </p>
                </div>
            )}

            {/* Fully Booked / Empty Period State */}
            {!loadingSlots && !isDayOff && !hasAnyBookable && (
                <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-200/80 text-red-800 text-xs font-bold flex items-center gap-2.5">
                    <Ban className="w-4 h-4 shrink-0 text-red-500" />
                    <span>
                        {visibleSlots.length === 0
                            ? 'لا توجد مواعيد متاحة في هذه الفترة. جرّب اختيار فترة أخرى أو يوماً آخر.'
                            : 'جميع المواعيد في هذه الفترة مكتملة بالكامل. يرجى اختيار يوم أو فترة أخرى.'}
                    </span>
                </div>
            )}

            {/* Morning Slots Grid */}
            {!isDayOff && visibleMorning && (
                <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                        <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="text-xs font-black text-slate-700 font-['Cairo']">
                            الفترة الصباحية
                        </span>
                        <span className="text-[11px] font-bold text-slate-400">
                            ({morningSlots.length})
                        </span>
                        <div className="flex-1 h-px bg-slate-100" />
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5">
                        {morningSlots.map(renderSlotButton)}
                    </div>
                </div>
            )}

            {/* Evening Slots Grid */}
            {!isDayOff && visibleEvening && (
                <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                        <Moon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="text-xs font-black text-slate-700 font-['Cairo']">
                            الفترة المسائية
                        </span>
                        <span className="text-[11px] font-bold text-slate-400">
                            ({eveningSlots.length})
                        </span>
                        <div className="flex-1 h-px bg-slate-100" />
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5">
                        {eveningSlots.map(renderSlotButton)}
                    </div>
                </div>
            )}

            {/* Minimal Unobtrusive Micro-Legend at Bottom */}
            {!isDayOff && visibleSlots.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-[11px] font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        <span>متاح (تأكيد فوري)</span>
                    </span>
                    {waitlistLimit > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                            <span>قائمة انتظار</span>
                        </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                        <span>محجوز</span>
                    </span>
                </div>
            )}

            {error && (
                <p className="text-xs text-red-600 font-bold flex items-center gap-1.5 pt-1">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </p>
            )}
        </section>
    );
});
BookingTimeSelector.displayName = 'BookingTimeSelector';

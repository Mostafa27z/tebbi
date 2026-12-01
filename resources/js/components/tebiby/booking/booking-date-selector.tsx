import React, { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PresetDay, getPresetDays } from './types';

interface BookingDateSelectorProps {
    stepNumber?: number;
    badgeIcon?: React.ReactNode;
    selectedDayIso: string;
    onSelectDay: (iso: string, formattedLabel: string) => void;
    showCustomDatePicker: boolean;
    onToggleCustomPicker: () => void;
    onCustomDateChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const BookingDateSelector: React.FC<BookingDateSelectorProps> = React.memo(({
    selectedDayIso,
    onSelectDay,
    showCustomDatePicker,
    onToggleCustomPicker,
    onCustomDateChange,
}) => {
    const daysList = useMemo(() => getPresetDays(), []);
    const isCustomDateSelected = useMemo(
        () => Boolean(selectedDayIso) && !daysList.some((d) => d.iso === selectedDayIso),
        [daysList, selectedDayIso]
    );

    return (
        <section className="space-y-3">
            {/* Compact Header */}
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h4 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo']">
                        اختر يوم الكشف
                    </h4>
                    <p className="text-[11.5px] text-slate-500 mt-0.5">
                        حدد اليوم المناسب أو اختر تاريخاً لاحقاً من التقويم
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onToggleCustomPicker}
                    className={cn(
                        'text-xs font-bold flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all cursor-pointer select-none border shrink-0 whitespace-nowrap',
                        showCustomDatePicker || isCustomDateSelected
                            ? 'bg-blue-50 text-[#005ab5] border-[#005ab5]/40 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:text-[#005ab5]'
                    )}
                >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>
                        {showCustomDatePicker
                            ? 'إخفاء التقويم'
                            : isCustomDateSelected
                              ? selectedDayIso
                              : 'تاريخ آخر'}
                    </span>
                </button>
            </div>

            {/* Inline Custom Date Picker */}
            {showCustomDatePicker && (
                <div className="p-3 rounded-2xl bg-blue-50/50 border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in duration-150">
                    <label className="text-xs font-bold text-slate-700 font-['Cairo'] shrink-0">
                        تاريخ مخصص:
                    </label>
                    <input
                        type="date"
                        min={daysList[0]?.iso}
                        value={selectedDayIso}
                        onChange={onCustomDateChange}
                        className="w-full sm:w-56 h-10 px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold bg-white focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 focus:outline-none"
                    />
                </div>
            )}

            {/* Tactile Calendar-Leaf Date Strip (Horizontal swipe on mobile, 6-col grid on sm+) */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-6 sm:gap-2.5">
                {daysList.map((day: PresetDay) => {
                    const isSelected = selectedDayIso === day.iso;
                    const [dayNum, ...monthParts] = day.dateStr.split(' ');
                    const monthLabel = monthParts.join(' ');

                    return (
                        <button
                            key={day.iso}
                            type="button"
                            onClick={() => onSelectDay(day.iso, day.fullFormatted)}
                            className={cn(
                                'min-w-[76px] sm:min-w-0 shrink-0 py-2.5 px-2 rounded-2xl border text-center transition-all duration-150 cursor-pointer select-none flex flex-col items-center justify-center gap-0.5',
                                isSelected
                                    ? 'bg-[#005ab5] border-[#005ab5] text-white shadow-sm shadow-blue-500/20'
                                    : 'bg-white border-slate-200/90 text-slate-700 hover:border-blue-300 hover:bg-blue-50/30'
                            )}
                        >
                            <span
                                className={cn(
                                    'text-[11px] font-bold leading-tight truncate max-w-full',
                                    isSelected ? 'text-blue-100' : 'text-slate-500'
                                )}
                            >
                                {day.label}
                            </span>

                            <span
                                className={cn(
                                    "text-lg sm:text-xl font-black font-['Cairo'] leading-tight mt-0.5",
                                    isSelected ? 'text-white' : 'text-slate-900'
                                )}
                            >
                                {dayNum}
                            </span>

                            <span
                                className={cn(
                                    'text-[10px] font-semibold leading-tight',
                                    isSelected ? 'text-blue-100/90' : 'text-slate-400'
                                )}
                            >
                                {monthLabel}
                            </span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
});
BookingDateSelector.displayName = 'BookingDateSelector';

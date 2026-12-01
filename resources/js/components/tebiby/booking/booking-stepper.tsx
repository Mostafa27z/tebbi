import React, { memo } from 'react';
import { Check, ClipboardList, CalendarClock, UserCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export type BookingStep = 1 | 2 | 3;

export interface BookingStepperProps {
    currentStep: BookingStep;
    onStepClick: (step: BookingStep) => void;
    canReachStep3?: boolean;
}

export const BookingStepper: React.FC<BookingStepperProps> = memo(function BookingStepper({
    currentStep,
    onStepClick,
    canReachStep3 = true,
}) {
    const steps: Array<{
        step: BookingStep;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        disabled?: boolean;
    }> = [
        { step: 1, label: 'نوع الكشف', icon: ClipboardList },
        { step: 2, label: 'اليوم والوقت', icon: CalendarClock },
        {
            step: 3,
            label: 'بيانات المريض',
            icon: UserCheck,
            disabled: currentStep < 3 && !canReachStep3,
        },
    ];

    return (
        <div
            className="shrink-0 bg-slate-50/80 border-b border-slate-200/80 px-3 sm:px-7 py-2.5 sm:py-3 font-['Tajawal']"
            dir="rtl"
        >
            <div className="flex items-center justify-between gap-1.5 sm:gap-4">
                {steps.map((item, idx) => {
                    const Icon = item.icon;
                    const isCompleted = item.step < currentStep;
                    const isActive = item.step === currentStep;
                    const isDisabled = Boolean(item.disabled);

                    return (
                        <React.Fragment key={item.step}>
                            <button
                                type="button"
                                disabled={isDisabled}
                                onClick={() => onStepClick(item.step)}
                                className={cn(
                                    'flex items-center gap-1.5 sm:gap-2 rounded-xl px-2 sm:px-3 py-1.5 transition-all select-none shrink-0',
                                    isActive && 'bg-white shadow-2xs ring-1 ring-[#005ab5]/20',
                                    isDisabled
                                        ? 'cursor-not-allowed opacity-50'
                                        : 'cursor-pointer hover:bg-white/80'
                                )}
                            >
                                <span
                                    className={cn(
                                        'w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 transition-all text-[11px] sm:text-xs font-black',
                                        isCompleted
                                            ? 'bg-emerald-500 text-white'
                                            : isActive
                                              ? 'bg-[#005ab5] text-white'
                                              : 'bg-slate-200/80 text-slate-500'
                                    )}
                                >
                                    {isCompleted ? (
                                        <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                                    ) : (
                                        <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                    )}
                                </span>

                                <span
                                    className={cn(
                                        "text-[11px] sm:text-xs font-black font-['Cairo'] whitespace-nowrap",
                                        isActive
                                            ? 'text-[#005ab5]'
                                            : isCompleted
                                              ? 'text-emerald-700'
                                              : 'text-slate-500'
                                    )}
                                >
                                    {item.label}
                                </span>
                            </button>

                            {idx < steps.length - 1 && (
                                <div className="flex-1 h-0.5 rounded-full bg-slate-200 overflow-hidden min-w-[8px] sm:min-w-[16px]">
                                    <div
                                        className={cn(
                                            'h-full rounded-full transition-all duration-300',
                                            item.step < currentStep ? 'w-full bg-emerald-500' : 'w-0'
                                        )}
                                    />
                                </div>
                            )}
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
    );
});

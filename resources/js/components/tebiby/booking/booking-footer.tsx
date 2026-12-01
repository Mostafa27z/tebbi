import React, { memo } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { LoadingButton } from '@/components/common/loading-button';
import type { SlotAvailabilityStatus } from './types';
import type { BookingStep } from './booking-stepper';

interface BookingFooterProps {
    currentStep: BookingStep;
    totalSteps?: number;
    onPrevStep: () => void;
    onNextStep: () => void;
    canProceed?: boolean;
    loadingSlots?: boolean;
    isInsurance: boolean;
    totalAmount: number;
    slotStatus?: SlotAvailabilityStatus;
    submitting: boolean;
    onClose: () => void;
    formId: string;
}

const formatPrice = (amount: number): string =>
    Number.isInteger(amount) ? String(amount) : amount.toFixed(2);

export const BookingFooter: React.FC<BookingFooterProps> = memo(function BookingFooter({
    currentStep,
    totalSteps = 3,
    onPrevStep,
    onNextStep,
    canProceed = true,
    loadingSlots = false,
    isInsurance,
    totalAmount,
    slotStatus = 'available',
    submitting,
    onClose,
    formId,
}) {
    const isWaitlist = slotStatus === 'waitlist';

    return (
        <div className="shrink-0 bg-white border-t border-slate-200/80 px-4 py-3 sm:px-7 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 z-20">
            <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                <span className="text-xs text-slate-500 font-bold font-['Cairo']">
                    الإجمالي المستحق:
                </span>
                <div className="flex items-center gap-2">
                    <span className="font-black text-lg sm:text-xl text-[#005ab5] font-['Cairo'] whitespace-nowrap">
                        {isInsurance ? '0 ر.س' : `${formatPrice(totalAmount)} ر.س`}
                    </span>
                    {isInsurance && (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            <span>مغطى بالتأمين</span>
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 w-full sm:w-auto">
                {currentStep === 1 ? (
                    <>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 sm:px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer select-none"
                        >
                            إلغاء
                        </button>
                        <button
                            type="button"
                            onClick={onNextStep}
                            className="flex-1 sm:flex-initial justify-center px-5 sm:px-7 py-2.5 rounded-xl bg-[#005ab5] hover:bg-[#00478f] text-white font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer select-none inline-flex items-center gap-2 font-['Cairo']"
                        >
                            <span>التالي: اختيار الموعد</span>
                            <ArrowLeft className="w-4 h-4 shrink-0" />
                        </button>
                    </>
                ) : currentStep < totalSteps ? (
                    <>
                        <button
                            type="button"
                            onClick={onPrevStep}
                            className="px-4 sm:px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer select-none inline-flex items-center gap-1.5"
                        >
                            <ArrowRight className="w-4 h-4 shrink-0" />
                            <span>السابق</span>
                        </button>
                        <button
                            type="button"
                            disabled={!canProceed || loadingSlots}
                            onClick={onNextStep}
                            className="flex-1 sm:flex-initial justify-center px-5 sm:px-7 py-2.5 rounded-xl bg-[#005ab5] hover:bg-[#00478f] text-white font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer select-none inline-flex items-center gap-2 font-['Cairo'] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <span>التالي: بيانات المريض</span>
                            <ArrowLeft className="w-4 h-4 shrink-0" />
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={onPrevStep}
                            className="px-4 sm:px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50 select-none inline-flex items-center gap-1.5"
                        >
                            <ArrowRight className="w-4 h-4 shrink-0" />
                            <span>السابق</span>
                        </button>

                        <LoadingButton
                            type="submit"
                            form={formId}
                            loading={submitting}
                            disabled={slotStatus === 'full'}
                            loadingText="جارٍ إصدار التذكرة..."
                            variant={isWaitlist ? 'amber' : 'primary'}
                            size="md"
                            icon={isWaitlist ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                            className="flex-1 sm:flex-initial px-4 sm:px-8 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-colors"
                        >
                            {isWaitlist ? 'إرسال طلب الحجز' : 'تأكيد الحجز وإصدار التذكرة'}
                        </LoadingButton>
                    </>
                )}
            </div>
        </div>
    );
});

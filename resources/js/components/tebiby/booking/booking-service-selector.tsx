import React from 'react';
import { Check, Clock, Stethoscope } from 'lucide-react';
import { cn, formatDurationArabic } from '@/lib/utils';
import type { DoctorServiceItem } from './types';

interface BookingServiceSelectorProps {
    stepNumber?: number;
    services: DoctorServiceItem[];
    selectedServiceId: number | null;
    onSelectService: (serviceId: number) => void;
    fallbackFee: number;
    fallbackDurationMinutes: number;
}

export const BookingServiceSelector: React.FC<BookingServiceSelectorProps> = React.memo(({
    services,
    selectedServiceId,
    onSelectService,
    fallbackFee,
    fallbackDurationMinutes,
}) => {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h4 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo']">
                        اختر نوع الكشف أو الإجراء الطبي
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                        يُحدد السعر ومدة الجلسة تلقائياً حسب الإجراء المختار
                    </p>
                </div>

                {services.length > 0 && (
                    <span className="text-[11px] font-bold text-[#005ab5] bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap">
                        {services.length} خيارات
                    </span>
                )}
            </div>

            {services.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {services.map((service) => {
                        const isSelected = service.id === selectedServiceId;

                        return (
                            <button
                                key={service.id}
                                type="button"
                                onClick={() => onSelectService(service.id)}
                                className={cn(
                                    'text-right p-4 rounded-2xl border transition-all duration-150 cursor-pointer select-none flex flex-col justify-between gap-3 group',
                                    isSelected
                                        ? 'bg-blue-50/60 border-[#005ab5] ring-2 ring-[#005ab5]/15 shadow-xs'
                                        : 'bg-white hover:bg-slate-50/80 border-slate-200 hover:border-blue-300'
                                )}
                            >
                                <div className="flex items-start justify-between gap-2.5 w-full">
                                    <div className="min-w-0 flex-1">
                                        <span
                                            className={cn(
                                                "block text-sm font-black font-['Cairo'] leading-snug",
                                                isSelected ? 'text-[#005ab5]' : 'text-slate-900'
                                            )}
                                        >
                                            {service.name}
                                        </span>
                                        {service.description && (
                                            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                                {service.description}
                                            </p>
                                        )}
                                    </div>

                                    <span
                                        className={cn(
                                            'w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors border',
                                            isSelected
                                                ? 'bg-[#005ab5] border-[#005ab5] text-white'
                                                : 'bg-white border-slate-300 text-transparent group-hover:border-blue-400'
                                        )}
                                    >
                                        <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 w-full">
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold',
                                            isSelected
                                                ? 'bg-white text-[#005ab5] border border-blue-200/80'
                                                : 'bg-slate-100/80 text-slate-600'
                                        )}
                                    >
                                        <Clock className="w-3 h-3 shrink-0" />
                                        <span>{formatDurationArabic(service.duration_minutes)}</span>
                                    </span>

                                    <span className="font-black text-sm text-emerald-700 font-['Cairo'] whitespace-nowrap shrink-0">
                                        {Number(service.price)} ر.س
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white text-[#005ab5] border border-blue-100 flex items-center justify-center shrink-0">
                            <Stethoscope className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <span className="block text-sm font-black text-slate-900 font-['Cairo']">
                                كشف استشاري عام
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                                <Clock className="w-3.5 h-3.5 text-[#005ab5]" />
                                <span>{formatDurationArabic(fallbackDurationMinutes)}</span>
                            </span>
                        </div>
                    </div>

                    <span className="font-black text-base text-emerald-700 font-['Cairo'] whitespace-nowrap shrink-0">
                        {Number(fallbackFee)} ر.س
                    </span>
                </div>
            )}
        </div>
    );
});
BookingServiceSelector.displayName = 'BookingServiceSelector';

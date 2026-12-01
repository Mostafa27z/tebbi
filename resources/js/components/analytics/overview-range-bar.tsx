import React from 'react';
import { BarChart3, Calendar, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { OverviewRange } from './types';

interface OverviewRangeBarProps {
    title: string;
    subtitle: string;
    range: OverviewRange;
    onRangeChange: (nextRange: OverviewRange) => void;
    onRefresh: () => void;
    loading?: boolean;
    generatedAt?: string;
    badge?: string;
}

const RANGE_OPTIONS: Array<{ value: OverviewRange; label: string }> = [
    { value: 'all', label: 'كل الأيام' },
    { value: '30d', label: 'آخر 30 يوم' },
    { value: '14d', label: 'آخر 14 يوم' },
    { value: '7d', label: 'آخر 7 أيام' },
];

export const OverviewRangeBar: React.FC<OverviewRangeBarProps> = React.memo(({
    title,
    subtitle,
    range,
    onRangeChange,
    onRefresh,
    loading = false,
    generatedAt,
    badge,
}) => {
    return (
        <div className="p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Title + Role Badge */}
            <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#005ab5] to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/20">
                    <BarChart3 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-base sm:text-lg font-black text-slate-900 font-['Cairo'] leading-snug">
                            {title}
                        </h1>
                        {badge && (
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#005ab5] border border-blue-100 text-[11px] font-bold whitespace-nowrap">
                                {badge}
                            </span>
                        )}
                    </div>
                    <p className="text-[11.5px] sm:text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {subtitle}
                    </p>
                </div>
            </div>

            {/* Responsive Range Selector & Refresh */}
            <div className="flex items-center justify-between lg:justify-end gap-2 shrink-0 w-full lg:w-auto pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                <div className="flex-1 lg:flex-initial overflow-x-auto no-scrollbar">
                    <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100/90 border border-slate-200/70 min-w-max">
                        {RANGE_OPTIONS.map((opt) => {
                            const isActive = range === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    disabled={loading}
                                    onClick={() => onRangeChange(opt.value)}
                                    className={cn(
                                        'px-2.5 sm:px-3 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer select-none whitespace-nowrap',
                                        isActive
                                            ? 'bg-[#005ab5] text-white shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                    )}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <button
                    type="button"
                    disabled={loading}
                    onClick={onRefresh}
                    className="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                    title="تحديث الإحصائيات الآن"
                >
                    {loading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#005ab5]" />
                    ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span className="hidden sm:inline">تحديث</span>
                </button>

                {generatedAt && (
                    <span className="hidden 2xl:inline-flex items-center gap-1 text-[11px] text-slate-400 font-mono shrink-0">
                        <Calendar className="w-3 h-3" />
                        <span dir="ltr">{generatedAt}</span>
                    </span>
                )}
            </div>
        </div>
    );
});
OverviewRangeBar.displayName = 'OverviewRangeBar';

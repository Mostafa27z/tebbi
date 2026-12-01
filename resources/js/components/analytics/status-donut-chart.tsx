import React, { useState } from 'react';
import { PieChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StatusSlice } from './types';

interface StatusDonutChartProps {
    title: string;
    subtitle: string;
    slices: StatusSlice[];
    totalCount: number;
    completionRate: number;
    loading?: boolean;
}

export const StatusDonutChart: React.FC<StatusDonutChartProps> = React.memo(({
    title,
    subtitle,
    slices,
    totalCount,
    completionRate,
    loading = false,
}) => {
    const [activeKey, setActiveKey] = useState<string | null>(null);

    const radius = 58;
    const circumference = 2 * Math.PI * radius;

    let cumulativeOffset = 0;
    const renderedSlices = slices
        .filter((s) => s.count > 0)
        .map((s) => {
            const fraction = totalCount > 0 ? s.count / totalCount : 0;
            const dashLength = fraction * circumference;
            const offset = cumulativeOffset;
            cumulativeOffset += dashLength;
            return { ...s, dashLength, offset };
        });

    const activeSlice = activeKey ? slices.find((s) => s.key === activeKey) : null;

    const handleToggleSlice = (key: string) => {
        setActiveKey((prev) => (prev === key ? null : key));
    };

    return (
        <div
            className={cn(
                'h-full p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between transition-opacity',
                loading ? 'opacity-60' : 'opacity-100'
            )}
        >
            <div>
                <div className="mb-4">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo'] flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#005ab5] flex items-center justify-center shrink-0">
                            <PieChart className="w-4 h-4" />
                        </span>
                        <span>{title}</span>
                    </h3>
                    <p className="text-[11.5px] sm:text-xs text-slate-500 mt-1">{subtitle}</p>
                </div>

                {/* SVG Donut Ring */}
                <div className="relative flex items-center justify-center my-2">
                    <svg width="164" height="164" viewBox="0 0 164 164" className="-rotate-90">
                        <circle
                            cx="82"
                            cy="82"
                            r={radius}
                            fill="transparent"
                            stroke="#f1f5f9"
                            strokeWidth="16"
                        />
                        {renderedSlices.map((slice) => {
                            const isActive = activeKey === slice.key;
                            return (
                                <circle
                                    key={slice.key}
                                    cx="82"
                                    cy="82"
                                    r={radius}
                                    fill="transparent"
                                    stroke={slice.color}
                                    strokeWidth={isActive ? 20 : 16}
                                    strokeDasharray={`${slice.dashLength} ${circumference}`}
                                    strokeDashoffset={-slice.offset}
                                    opacity={activeKey && !isActive ? 0.45 : 1}
                                    className="transition-all duration-200 cursor-pointer"
                                    onMouseEnter={() => setActiveKey(slice.key)}
                                    onMouseLeave={() => setActiveKey(null)}
                                    onClick={() => handleToggleSlice(slice.key)}
                                />
                            );
                        })}
                    </svg>

                    {/* Center KPI */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                        {activeSlice ? (
                            <>
                                <span
                                    className="text-2xl font-black font-['Cairo'] leading-none"
                                    style={{ color: activeSlice.color }}
                                >
                                    {activeSlice.count}
                                </span>
                                <span className="text-[10.5px] font-bold text-slate-600 mt-1 max-w-[96px] truncate">
                                    {activeSlice.label}
                                </span>
                                <span className="text-[10px] font-mono font-bold text-slate-400 mt-0.5">
                                    {activeSlice.percentage}%
                                </span>
                            </>
                        ) : (
                            <>
                                <span className="text-2xl font-black text-slate-900 font-['Cairo'] leading-none">
                                    {totalCount}
                                </span>
                                <span className="text-[10.5px] font-bold text-slate-500 mt-1">
                                    إجمالي المواعيد
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold mt-1">
                                    إنجاز {completionRate}%
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Interactive Legend with Subtle Progress Bars */}
            <div className="space-y-1.5 mt-4 pt-3.5 border-t border-slate-100">
                {slices.map((s) => {
                    const isActive = activeKey === s.key;
                    return (
                        <button
                            key={s.key}
                            type="button"
                            onMouseEnter={() => setActiveKey(s.key)}
                            onMouseLeave={() => setActiveKey(null)}
                            onClick={() => handleToggleSlice(s.key)}
                            className={cn(
                                'w-full text-right px-2.5 py-2 rounded-xl transition-all cursor-pointer border',
                                isActive
                                    ? 'bg-slate-50 border-slate-200 shadow-2xs'
                                    : 'bg-transparent border-transparent hover:bg-slate-50/70'
                            )}
                        >
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: s.color }}
                                    />
                                    <span className="font-bold text-slate-700 truncate">
                                        {s.label}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 font-mono">
                                    <span className="font-black text-slate-900">{s.count}</span>
                                    <span className="text-[10px] text-slate-400 min-w-[40px] text-left">
                                        ({s.percentage}%)
                                    </span>
                                </div>
                            </div>
                            <div className="w-full h-1 rounded-full bg-slate-100 overflow-hidden mt-1.5">
                                <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{
                                        width: `${Math.min(100, Math.max(s.count > 0 ? 3 : 0, s.percentage))}%`,
                                        backgroundColor: s.color,
                                    }}
                                />
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
});
StatusDonutChart.displayName = 'StatusDonutChart';

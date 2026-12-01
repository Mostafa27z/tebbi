import React, { useState, useMemo, useEffect } from 'react';
import { TrendingUp, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DailyTrendPoint } from './types';

interface DailyTrendChartProps {
    title: string;
    subtitle: string;
    data: DailyTrendPoint[];
    loading?: boolean;
}

export const DailyTrendChart: React.FC<DailyTrendChartProps> = React.memo(({
    title,
    subtitle,
    data,
    loading = false,
}) => {
    // Active index supports both hover (desktop) and tap/click (mobile)
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    // Pre-select the peak or latest day so the detail strip is immediately informative
    const defaultIndex = useMemo(() => {
        if (data.length === 0) return null;
        let peakIdx = data.length - 1;
        let peakVal = -1;
        for (let i = 0; i < data.length; i++) {
            if (data[i].total >= peakVal) {
                peakVal = data[i].total;
                peakIdx = i;
            }
        }
        return peakIdx;
    }, [data]);

    useEffect(() => {
        setActiveIndex(null);
    }, [data]);

    const resolvedIndex = activeIndex ?? defaultIndex;
    const activePoint = resolvedIndex !== null ? data[resolvedIndex] ?? null : null;

    const maxValue = useMemo(() => {
        const m = Math.max(...data.map((d) => Math.max(d.total, d.completed, d.no_show)), 0);
        return m > 0 ? m : 4;
    }, [data]);

    const yTicks = useMemo(() => {
        const step = Math.max(1, Math.ceil(maxValue / 4));
        return [step * 4, step * 3, step * 2, step, 0];
    }, [maxValue]);

    const chartMax = yTicks[0] || 4;
    const totalInPeriod = useMemo(() => data.reduce((acc, d) => acc + d.total, 0), [data]);
    const completedInPeriod = useMemo(() => data.reduce((acc, d) => acc + d.completed, 0), [data]);
    const noShowInPeriod = useMemo(() => data.reduce((acc, d) => acc + d.no_show, 0), [data]);

    // Unified SVG geometry so Y-axis ticks, gridlines, bars, lines, and X labels align to the exact pixel
    const svgWidth = 680;
    const svgHeight = 256;
    const padLeft = 36;
    const padRight = 22;
    const padTop = 18;
    const padBottom = 34;
    const plotW = svgWidth - padLeft - padRight;
    const plotH = svgHeight - padTop - padBottom;
    const baseY = padTop + plotH;

    const points = useMemo(() => {
        if (data.length === 0) return [];
        const innerPad = data.length > 1 ? Math.min(24, plotW / (data.length * 2)) : plotW / 2;
        const usableW = Math.max(1, plotW - innerPad * 2);

        return data.map((d, i) => {
            const x =
                data.length === 1
                    ? padLeft + plotW / 2
                    : padLeft + innerPad + (i / (data.length - 1)) * usableW;
            const yTotal = baseY - (d.total / chartMax) * plotH;
            const yCompleted = baseY - (d.completed / chartMax) * plotH;
            return { x, yTotal, yCompleted, d };
        });
    }, [data, chartMax, plotW, plotH, baseY]);

    const totalLinePath = useMemo(() => {
        if (points.length === 0) return '';
        return points
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yTotal.toFixed(1)}`)
            .join(' ');
    }, [points]);

    const totalAreaPath = useMemo(() => {
        if (points.length === 0) return '';
        const first = points[0];
        const last = points[points.length - 1];
        return `${totalLinePath} L ${last.x.toFixed(1)} ${baseY.toFixed(1)} L ${first.x.toFixed(1)} ${baseY.toFixed(1)} Z`;
    }, [points, totalLinePath, baseY]);

    const completedLinePath = useMemo(() => {
        if (points.length === 0) return '';
        return points
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yCompleted.toFixed(1)}`)
            .join(' ');
    }, [points]);

    const labelStep = data.length <= 10 ? 1 : data.length <= 16 ? 2 : 3;

    return (
        <div
            className={cn(
                'h-full p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between transition-opacity',
                loading ? 'opacity-60' : 'opacity-100'
            )}
        >
            {/* Header + Legend */}
            <div className="space-y-3 mb-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo'] flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#005ab5] flex items-center justify-center shrink-0">
                                <TrendingUp className="w-4 h-4" />
                            </span>
                            <span className="truncate">{title}</span>
                        </h3>
                        <p className="text-[11.5px] sm:text-xs text-slate-500 mt-1 leading-relaxed">
                            {subtitle}
                        </p>
                    </div>

                    {/* Compact Pill Legend */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] font-bold shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50/80 text-[#005ab5] border border-blue-100">
                            <span className="w-2 h-2 rounded-full bg-[#005ab5]" />
                            <span>إجمالي ({totalInPeriod})</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/80 text-emerald-700 border border-emerald-100">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span>مكتملة ({completedInPeriod})</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50/80 text-amber-700 border border-amber-100">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            <span>لم يحضر ({noShowInPeriod})</span>
                        </span>
                    </div>
                </div>

                {/* Selected / Hovered Day Readout Bar (Mobile-Friendly Tap & Desktop Hover) */}
                {activePoint && (
                    <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50/90 border border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-black text-slate-800 font-['Cairo']">
                            <CalendarDays className="w-3.5 h-3.5 text-[#005ab5] shrink-0" />
                            <span>{activePoint.day_name}</span>
                            <span className="text-[11px] font-mono font-bold text-slate-400" dir="ltr">
                                {activePoint.date}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] font-bold">
                            <span className="px-2 py-0.5 rounded-lg bg-white border border-blue-100 text-[#005ab5]">
                                الإجمالي: <span className="font-mono font-black">{activePoint.total}</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-white border border-emerald-100 text-emerald-700">
                                مكتملة: <span className="font-mono font-black">{activePoint.completed}</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-white border border-amber-100 text-amber-700">
                                لم يحضر: <span className="font-mono font-black">{activePoint.no_show}</span>
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Chart Body */}
            {data.length === 0 ? (
                <div className="flex-1 min-h-[220px] flex flex-col items-center justify-center text-xs text-slate-400 font-bold bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    لا توجد بيانات مواعيد مسجلة في هذه الفترة
                </div>
            ) : (
                <div className="flex-1 flex flex-col justify-end">
                    <div
                        className="w-full overflow-x-auto pb-1 -mx-1 px-1"
                        dir="ltr"
                        onMouseLeave={() => setActiveIndex(null)}
                    >
                        <div className="min-w-[520px] sm:min-w-0 w-full">
                            <svg
                                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                                className="w-full h-auto block select-none"
                                role="img"
                                aria-label={title}
                            >
                                <defs>
                                    <linearGradient id="tebbiAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#005ab5" stopOpacity="0.18" />
                                        <stop offset="100%" stopColor="#005ab5" stopOpacity="0.01" />
                                    </linearGradient>
                                </defs>

                                {/* Y-Axis Gridlines + Pixel-Aligned Labels */}
                                {yTicks.map((tick, idx) => {
                                    const ratio = idx / (yTicks.length - 1);
                                    const y = padTop + plotH * ratio;
                                    const isZero = idx === yTicks.length - 1;

                                    return (
                                        <g key={tick}>
                                            <line
                                                x1={padLeft}
                                                x2={svgWidth - padRight}
                                                y1={y}
                                                y2={y}
                                                stroke={isZero ? '#cbd5e1' : '#e2e8f0'}
                                                strokeDasharray={isZero ? undefined : '4 4'}
                                                strokeWidth={isZero ? '1.25' : '1'}
                                            />
                                            <text
                                                x={padLeft - 8}
                                                y={y + 3.5}
                                                textAnchor="end"
                                                fontSize="10.5"
                                                fontWeight="600"
                                                fill="#94a3b8"
                                                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                                            >
                                                {tick}
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* Soft Area under Total Line */}
                                {totalAreaPath && (
                                    <path d={totalAreaPath} fill="url(#tebbiAreaGrad)" />
                                )}

                                {/* Grouped Bars Anchored Directly on baseY (Exact 0 Line) */}
                                {points.map((p, idx) => {
                                    const barW = Math.min(11, Math.max(5, plotW / (data.length * 4)));
                                    const compH = (p.d.completed / chartMax) * plotH;
                                    const noShowH = (p.d.no_show / chartMax) * plotH;
                                    const isSelected = resolvedIndex === idx;

                                    return (
                                        <g key={p.d.date}>
                                            {isSelected && (
                                                <rect
                                                    x={p.x - barW - 5}
                                                    y={padTop}
                                                    width={barW * 2 + 10}
                                                    height={plotH}
                                                    rx="6"
                                                    fill="#005ab5"
                                                    fillOpacity="0.06"
                                                />
                                            )}

                                            {p.d.completed > 0 && (
                                                <rect
                                                    x={p.x - barW - 1}
                                                    y={baseY - compH}
                                                    width={barW}
                                                    height={compH}
                                                    rx="3"
                                                    fill="#10b981"
                                                    opacity={isSelected ? 1 : 0.8}
                                                />
                                            )}

                                            {p.d.no_show > 0 && (
                                                <rect
                                                    x={p.x + 1}
                                                    y={baseY - noShowH}
                                                    width={barW}
                                                    height={noShowH}
                                                    rx="3"
                                                    fill="#f59e0b"
                                                    opacity={isSelected ? 1 : 0.85}
                                                />
                                            )}
                                        </g>
                                    );
                                })}

                                {/* Completed Dashed Trend Line */}
                                {completedLinePath && (
                                    <path
                                        d={completedLinePath}
                                        fill="none"
                                        stroke="#059669"
                                        strokeWidth="1.6"
                                        strokeDasharray="4 3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                )}

                                {/* Total Primary Trend Line */}
                                {totalLinePath && (
                                    <path
                                        d={totalLinePath}
                                        fill="none"
                                        stroke="#005ab5"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                )}

                                {/* Data Points, X-Axis Labels & Touch/Hover Hit Targets */}
                                {points.map((p, idx) => {
                                    const isSelected = resolvedIndex === idx;
                                    const colW =
                                        data.length > 1
                                            ? Math.max(24, plotW / data.length)
                                            : plotW;
                                    const showLabel =
                                        idx === 0 ||
                                        idx === data.length - 1 ||
                                        idx % labelStep === 0 ||
                                        isSelected;

                                    return (
                                        <g
                                            key={p.d.date}
                                            className="cursor-pointer"
                                            onMouseEnter={() => setActiveIndex(idx)}
                                            onClick={() => setActiveIndex(idx)}
                                        >
                                            {isSelected && (
                                                <line
                                                    x1={p.x}
                                                    x2={p.x}
                                                    y1={padTop}
                                                    y2={baseY}
                                                    stroke="#005ab5"
                                                    strokeOpacity="0.3"
                                                    strokeDasharray="3 3"
                                                    strokeWidth="1.25"
                                                />
                                            )}

                                            <circle
                                                cx={p.x}
                                                cy={p.yTotal}
                                                r={isSelected ? 5.5 : 3.5}
                                                fill="#ffffff"
                                                stroke="#005ab5"
                                                strokeWidth={isSelected ? '3' : '2.25'}
                                            />

                                            {showLabel && (
                                                <text
                                                    x={p.x}
                                                    y={baseY + 20}
                                                    textAnchor="middle"
                                                    fontSize="10.5"
                                                    fontWeight={isSelected ? '800' : '600'}
                                                    fill={isSelected ? '#005ab5' : '#64748b'}
                                                    fontFamily="Tajawal, ui-sans-serif, system-ui, sans-serif"
                                                >
                                                    {data.length <= 7 ? p.d.day_name : p.d.label}
                                                </text>
                                            )}

                                            <rect
                                                x={p.x - colW / 2}
                                                y={0}
                                                width={colW}
                                                height={svgHeight}
                                                fill="transparent"
                                            />
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>
                    </div>

                    <p className="text-[10.5px] text-slate-400 text-center sm:text-right mt-2">
                        اضغط أو مرّر المؤشر على أي يوم لعرض تفصيل الحجوزات • اسحب أفقياً على الجوال لعرض كافة الأيام
                    </p>
                </div>
            )}
        </div>
    );
});
DailyTrendChart.displayName = 'DailyTrendChart';

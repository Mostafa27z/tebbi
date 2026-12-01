import React from 'react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon?: React.ReactNode;
    iconBg?: string;
    trend?: string;
    className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
    title,
    value,
    subtitle,
    icon,
    iconBg = 'bg-slate-50',
    trend,
    className,
}) => {
    return (
        <div
            className={cn(
                'p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-slate-300/80 transition-all flex flex-col justify-between text-right relative overflow-hidden group',
                className
            )}
        >
            <div className="flex items-start justify-between gap-2 mb-2.5 sm:mb-3">
                <span className="text-[11px] sm:text-xs font-bold text-slate-500 font-['Cairo'] leading-snug">
                    {title}
                </span>
                {icon && (
                    <div
                        className={cn(
                            'w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105',
                            iconBg
                        )}
                    >
                        {icon}
                    </div>
                )}
            </div>
            <div className="text-xl sm:text-2xl lg:text-[26px] font-black text-slate-900 font-['Cairo'] tracking-tight leading-tight">
                {value}
            </div>
            {(subtitle || trend) && (
                <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-xs text-slate-500 font-medium pt-2 border-t border-slate-100 mt-2.5">
                    {subtitle && <span className="truncate">{subtitle}</span>}
                    {trend && (
                        <span className="font-bold text-emerald-600 font-mono shrink-0">
                            {trend}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
};

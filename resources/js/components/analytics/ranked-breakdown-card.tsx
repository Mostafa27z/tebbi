import React from 'react';

export interface RankedBarItem {
    key: string | number;
    label: string;
    sublabel?: string;
    valueText: string;
    percentage: number;
    color?: string;
}

interface RankedBreakdownCardProps {
    title: string;
    subtitle: string;
    icon?: React.ReactNode;
    items: RankedBarItem[];
    emptyText?: string;
    accentColor?: string;
}

export const RankedBreakdownCard: React.FC<RankedBreakdownCardProps> = React.memo(({
    title,
    subtitle,
    icon,
    items,
    emptyText = 'لا توجد بيانات كافية في هذه الفترة',
    accentColor = '#005ab5',
}) => {
    return (
        <div className="h-full p-4 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col">
            <div className="pb-4 mb-4 border-b border-slate-100">
                <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Cairo'] flex items-center gap-2">
                    {icon && (
                        <span className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                            {icon}
                        </span>
                    )}
                    <span>{title}</span>
                </h3>
                <p className="text-[11.5px] sm:text-xs text-slate-500 mt-1">{subtitle}</p>
            </div>

            {items.length === 0 ? (
                <div className="flex-1 py-10 flex items-center justify-center text-xs font-bold text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    {emptyText}
                </div>
            ) : (
                <div className="space-y-3.5 flex-1">
                    {items.map((item, idx) => {
                        const barColor = item.color || accentColor;
                        const fillWidth = Math.min(100, Math.max(item.percentage > 0 ? 4 : 0, item.percentage));

                        return (
                            <div
                                key={item.key}
                                className="p-3 rounded-2xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors space-y-2"
                            >
                                <div className="flex items-start justify-between gap-2.5 text-xs">
                                    <div className="flex items-start gap-2.5 min-w-0">
                                        <span
                                            className="w-5 h-5 rounded-lg text-[10.5px] font-mono font-black flex items-center justify-center shrink-0 mt-0.5 text-white"
                                            style={{ backgroundColor: barColor }}
                                        >
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0">
                                            <span className="font-bold text-slate-900 font-['Cairo'] block truncate">
                                                {item.label}
                                            </span>
                                            {item.sublabel && (
                                                <span className="text-[10.5px] text-slate-500 block truncate mt-0.5">
                                                    {item.sublabel}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200/80 font-mono font-bold text-[11px] text-slate-700 whitespace-nowrap shrink-0">
                                        {item.valueText}
                                    </span>
                                </div>

                                <div className="w-full h-2 rounded-full bg-slate-200/70 overflow-hidden" dir="rtl">
                                    <div
                                        className="h-full rounded-full transition-all duration-300"
                                        style={{
                                            width: `${fillWidth}%`,
                                            backgroundColor: barColor,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
});
RankedBreakdownCard.displayName = 'RankedBreakdownCard';

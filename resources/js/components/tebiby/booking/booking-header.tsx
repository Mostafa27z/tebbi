import React, { memo, useState } from 'react';
import { X, Building2, Stethoscope } from 'lucide-react';
import { Doctor } from './types';

interface BookingHeaderProps {
    doctor: Doctor;
    onClose: () => void;
}

const getInitials = (name: string): string => {
    const cleaned = name.replace(/^د\.?\s*/u, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`;
    return cleaned.slice(0, 2) || 'ط';
};

export const BookingHeader: React.FC<BookingHeaderProps> = memo(function BookingHeader({
    doctor,
    onClose,
}) {
    const [imgFailed, setImgFailed] = useState(false);
    const hasAvatar = Boolean(doctor.user.avatar) && !imgFailed;

    return (
        <div className="shrink-0 bg-gradient-to-l from-[#005ab5] to-[#00448a] text-white px-4 py-3.5 sm:px-7 sm:py-4 border-b border-blue-900/20">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                        {hasAvatar ? (
                            <img
                                src={doctor.user.avatar}
                                alt={doctor.user.name}
                                onError={() => setImgFailed(true)}
                                className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl object-cover ring-2 ring-white/30 bg-white/10"
                            />
                        ) : (
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/15 ring-2 ring-white/30 text-white font-black text-sm flex items-center justify-center font-['Cairo'] select-none">
                                {getInitials(doctor.user.name)}
                            </div>
                        )}
                        <span className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-[#004c99]" />
                    </div>

                    <div className="min-w-0">
                        <h3 className="font-black text-sm sm:text-lg text-white font-['Cairo'] truncate leading-snug">
                            {doctor.user.name}
                        </h3>
                        <div className="text-[11px] sm:text-xs text-blue-100/90 font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                            {doctor.specialty && (
                                <span className="inline-flex items-center gap-1">
                                    <Stethoscope className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-200 shrink-0" />
                                    <span className="truncate">{doctor.specialty.name_ar}</span>
                                </span>
                            )}
                            <span className="text-blue-300/60 hidden sm:inline">•</span>
                            <span className="inline-flex items-center gap-1 min-w-0">
                                <Building2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-200 shrink-0" />
                                <span className="truncate">{doctor.clinic.name}</span>
                            </span>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    title="إغلاق النافذة"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
});

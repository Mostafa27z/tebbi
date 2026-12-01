import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { Star, Send, Sparkles } from 'lucide-react';
import { Modal, ModalFooter } from '@/components/common';
import { notify } from '@/components/common/toast';
import { cn } from '@/lib/utils';
import { formatDoctorDisplayName } from './helpers';

export interface RateableAppointment {
    id: number;
    appointment_date?: string;
    doctor?: {
        user?: { name?: string; avatar?: string | null };
        specialty?: { name_ar?: string };
        clinic?: { name?: string };
    };
    facility?: { name?: string };
    review?: {
        id: number;
        rating: number;
        comment?: string | null;
    } | null;
}

interface RateDoctorModalProps {
    appointment: RateableAppointment | null;
    onClose: () => void;
}

const RATING_LABELS: Record<number, { label: string; tone: string }> = {
    1: { label: 'تجربة غير مرضية', tone: 'text-red-600' },
    2: { label: 'أقل من المتوقع', tone: 'text-orange-600' },
    3: { label: 'تجربة مقبولة', tone: 'text-amber-600' },
    4: { label: 'تجربة ممتازة', tone: 'text-emerald-600' },
    5: { label: 'تجربة رائعة جداً', tone: 'text-emerald-700' },
};

const QUICK_TAGS = [
    'دقيق في الموعد',
    'حسن الاستماع والاهتمام',
    'شرح واضح للحالة والعلاج',
    'عيادة نظيفة ومنظمة',
];

export const RateDoctorModal: React.FC<RateDoctorModalProps> = React.memo(({
    appointment,
    onClose,
}) => {
    const [rating, setRating] = useState<number>(5);
    const [hoveredStar, setHoveredStar] = useState<number | null>(null);
    const [comment, setComment] = useState<string>('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (appointment) {
            setRating(appointment.review?.rating ?? 5);
            setComment(appointment.review?.comment ?? '');
            setHoveredStar(null);
            setSubmitting(false);
        }
    }, [appointment]);

    if (!appointment) return null;

    const doctorName = formatDoctorDisplayName(appointment.doctor?.user?.name);
    const specialty = appointment.doctor?.specialty?.name_ar;
    const facilityName = appointment.facility?.name || appointment.doctor?.clinic?.name;
    const activeStar = hoveredStar ?? rating;
    const activeRatingMeta = RATING_LABELS[activeStar] || RATING_LABELS[5];
    const isEdit = Boolean(appointment.review);

    const handleToggleQuickTag = (tag: string) => {
        setComment((prev) => {
            if (prev.includes(tag)) {
                return prev
                    .split(' • ')
                    .filter((part) => part.trim() !== tag)
                    .join(' • ');
            }
            return prev.trim() ? `${prev.trim()} • ${tag}` : tag;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (rating < 1 || rating > 5) return;

        setSubmitting(true);
        router.post(
            `/patient/appointments/${appointment.id}/review`,
            {
                rating,
                comment: comment.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    notify.success(
                        isEdit
                            ? 'تم تحديث تقييمك للطبيب بنجاح.'
                            : 'شكراً لتقييمك! تمت إضافة تقييمك بنجاح.'
                    );
                    onClose();
                },
                onError: (errors) => {
                    const msg =
                        (errors as Record<string, string>).rating ||
                        (errors as Record<string, string>).appointment ||
                        'تعذر حفظ التقييم، يرجى المحاولة مرة أخرى.';
                    notify.error(msg);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <Modal
            isOpen={Boolean(appointment)}
            onClose={onClose}
            title={isEdit ? 'تعديل تقييمك للطبيب' : 'تقييم تجربتك مع الطبيب'}
            description="تقييمك الحقيقي يساعد المرضى الآخرين ويحسّن جودة الرعاية الطبية"
            headerIcon={<Star className="w-5 h-5 fill-amber-400 text-amber-500" />}
            maxWidth="md"
        >
            <form onSubmit={handleSubmit} className="space-y-5 font-['Tajawal']" dir="rtl">
                {/* Doctor Context Strip */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <span className="block font-black text-sm text-slate-900 font-['Cairo'] truncate">
                            {doctorName}
                        </span>
                        <span className="block text-xs text-slate-500 truncate mt-0.5">
                            {[specialty, facilityName].filter(Boolean).join(' • ')}
                        </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-black font-mono shrink-0">
                        {activeStar}.0 ★
                    </span>
                </div>

                {/* Interactive 5-Star Selector */}
                <div className="py-3 px-4 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2.5">
                    <span className="block text-xs font-bold text-slate-500">
                        كيف كانت تجربتك في هذه الزيارة؟
                    </span>

                    <div
                        className="flex items-center justify-center gap-2 sm:gap-3"
                        dir="ltr"
                        onMouseLeave={() => setHoveredStar(null)}
                    >
                        {[1, 2, 3, 4, 5].map((starValue) => {
                            const filled = starValue <= activeStar;
                            return (
                                <button
                                    key={starValue}
                                    type="button"
                                    onMouseEnter={() => setHoveredStar(starValue)}
                                    onClick={() => setRating(starValue)}
                                    className="p-1.5 rounded-xl transition-transform hover:scale-110 active:scale-95 cursor-pointer focus:outline-none"
                                    aria-label={`تقييم ${starValue} من 5`}
                                >
                                    <Star
                                        className={cn(
                                            'w-9 h-9 sm:w-10 sm:h-10 transition-colors',
                                            filled
                                                ? 'fill-amber-400 text-amber-400 drop-shadow-xs'
                                                : 'fill-slate-100 text-slate-300'
                                        )}
                                    />
                                </button>
                            );
                        })}
                    </div>

                    <span className={cn("block text-xs sm:text-sm font-black font-['Cairo']", activeRatingMeta.tone)}>
                        {activeRatingMeta.label}
                    </span>
                </div>

                {/* Quick Feedback Chips */}
                <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#005ab5]" />
                        <span>إضافات سريعة لتقييمك (اختياري):</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {QUICK_TAGS.map((tag) => {
                            const selected = comment.includes(tag);
                            return (
                                <button
                                    key={tag}
                                    type="button"
                                    onClick={() => handleToggleQuickTag(tag)}
                                    className={cn(
                                        'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer select-none',
                                        selected
                                            ? 'bg-blue-50 border-[#005ab5] text-[#005ab5]'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    )}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Optional Comment Textarea */}
                <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 font-['Cairo']">
                        رأيك وملاحظاتك حول الزيارة (اختياري)
                    </label>
                    <textarea
                        rows={3}
                        maxLength={600}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="شاركنا تجربتك مع الطبيب والعيادة..."
                        className="w-full p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white text-xs sm:text-sm text-slate-800 font-medium focus:border-[#005ab5] focus:ring-2 focus:ring-[#005ab5]/15 focus:outline-none resize-none transition-all"
                    />
                    <span className="block text-[10.5px] text-slate-400 text-left font-mono">
                        {comment.length} / 600
                    </span>
                </div>

                <ModalFooter
                    onCancel={onClose}
                    loading={submitting}
                    loadingText="جارٍ حفظ التقييم..."
                    submitText={isEdit ? 'تحديث التقييم' : 'إرسال التقييم'}
                    submitVariant="primary"
                    submitIcon={<Send className="w-4 h-4" />}
                />
            </form>
        </Modal>
    );
});
RateDoctorModal.displayName = 'RateDoctorModal';

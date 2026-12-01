export interface DoctorScheduleShift {
    id: number;
    day_of_week: number;
    day_name: string;
    start_time: string;
    end_time: string;
    start_formatted: string;
    end_formatted: string;
    slot_duration_minutes: number;
    max_daily_patients: number;
    is_active: boolean;
    period_label: string;
    slots_count: number;
}

export const WEEK_DAYS_AR: Array<{ value: number; label: string }> = [
    { value: 0, label: 'الأحد' },
    { value: 1, label: 'الإثنين' },
    { value: 2, label: 'الثلاثاء' },
    { value: 3, label: 'الأربعاء' },
    { value: 4, label: 'الخميس' },
    { value: 5, label: 'الجمعة' },
    { value: 6, label: 'السبت' },
];

export const SHIFT_PRESETS: Array<{ label: string; start: string; end: string }> = [
    { label: 'صباحي (9 ص – 1 م)', start: '09:00', end: '13:00' },
    { label: 'ظهيرة (1 م – 5 م)', start: '13:00', end: '17:00' },
    { label: 'مسائي (4 م – 10 م)', start: '16:00', end: '22:00' },
    { label: 'دوام كامل (9 ص – 5 م)', start: '09:00', end: '17:00' },
];

export const SLOT_DURATION_OPTIONS = [15, 20, 30, 45, 60] as const;

export function calculateSlotsCount(startHm: string, endHm: string, durationMinutes: number): number {
    if (!startHm || !endHm || durationMinutes < 5) return 0;
    const [sh, sm] = startHm.split(':').map(Number);
    const [eh, em] = endHm.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) return 0;
    return Math.ceil((endMin - startMin) / durationMinutes);
}

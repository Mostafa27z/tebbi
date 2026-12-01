export function formatDoctorDisplayName(rawName?: string | null): string {
    const trimmed = (rawName || '').trim();
    if (!trimmed) return 'الطبيب المعالج';
    if (/^(د\.|د\s|الدكتور|الدكتورة)/u.test(trimmed)) {
        return trimmed.replace(/^د\.\s*د\.\s*/u, 'د. ');
    }
    return `د. ${trimmed}`;
}

export function formatTimeArabic12h(rawTime?: string | null): string {
    if (!rawTime) return '—';
    const clean = rawTime.trim();
    if (/[صم]/.test(clean)) return clean;

    const match = clean.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return clean;

    const h24 = parseInt(match[1], 10);
    const mins = match[2];
    const period = h24 >= 12 ? 'م' : 'ص';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

    return `${String(h12).padStart(2, '0')}:${mins} ${period}`;
}

export function getNameInitials(rawName?: string | null): string {
    const cleaned = (rawName || '')
        .replace(/^(د\.|الدكتور|الدكتورة)\s*/u, '')
        .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`;
    }
    return cleaned.slice(0, 2) || 'م';
}

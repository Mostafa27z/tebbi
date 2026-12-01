@props([
    'patient',
    'doctor',
])

<section class="info-grid-2">
    <div class="info-panel">
        <div class="info-panel-head">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>بيانات المريض</span>
        </div>
        <div class="info-kv-grid">
            <div class="kv-item kv-span-2">
                <span class="kv-label">اسم المريض</span>
                <span class="kv-value kv-value-strong">{{ $patient['name'] }}</span>
            </div>
            <div class="kv-item">
                <span class="kv-label">الهوية / الإقامة</span>
                <span class="kv-value kv-mono">{{ $patient['national_id'] }}</span>
            </div>
            <div class="kv-item">
                <span class="kv-label">رقم الجوال</span>
                <span class="kv-value kv-mono">{{ $patient['phone'] }}</span>
            </div>
        </div>
    </div>

    <div class="info-panel">
        <div class="info-panel-head">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"></path>
                <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"></path>
                <circle cx="20" cy="10" r="2"></circle>
            </svg>
            <span>الطبيب المعالج</span>
        </div>
        <div class="info-kv-grid">
            <div class="kv-item kv-span-2">
                <span class="kv-label">الاسم</span>
                <span class="kv-value kv-value-strong">{{ $doctor['name'] }}</span>
            </div>
            <div class="kv-item kv-span-2">
                <span class="kv-label">التخصص الطبي</span>
                <span class="kv-value">{{ $doctor['specialty'] }}</span>
            </div>
        </div>
    </div>
</section>

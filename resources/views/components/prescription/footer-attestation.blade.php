@props([
    'doctor',
    'facility',
    'code',
])

<div class="rx-bottom-section">
    <div class="attestation-row">
        <div class="official-seal-box">
            <div class="seal-info">
                <div class="seal-icon-wrap">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                        <path d="m9 12 2 2 4-4"></path>
                    </svg>
                </div>
                <div>
                    <div class="seal-title">روشتة إلكترونية معتمدة رسمياً</div>
                    <div class="seal-desc">
                        مصدّقة رقمياً عبر نظام إدارة المنشآت الصحية (نَسَق خفَّاق) ومتوافقة مع معايير وزارة الصحة (MOH) — لا تتطلب توقيعاً ورقياً.
                    </div>
                </div>
            </div>

            <div class="qr-box" title="رمز التحقق الإلكتروني للوصفة">
                <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
                    <rect x="10" y="10" width="26" height="26" rx="4" fill="#005ab5" />
                    <rect x="15" y="15" width="16" height="16" rx="2" fill="#ffffff" />
                    <rect x="19" y="19" width="8" height="8" rx="1" fill="#005ab5" />
                    <rect x="64" y="10" width="26" height="26" rx="4" fill="#005ab5" />
                    <rect x="69" y="15" width="16" height="16" rx="2" fill="#ffffff" />
                    <rect x="73" y="19" width="8" height="8" rx="1" fill="#005ab5" />
                    <rect x="10" y="64" width="26" height="26" rx="4" fill="#005ab5" />
                    <rect x="15" y="69" width="16" height="16" rx="2" fill="#ffffff" />
                    <rect x="19" y="73" width="8" height="8" rx="1" fill="#005ab5" />
                    <rect x="42" y="12" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="52" y="18" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="42" y="24" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="48" y="32" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="12" y="44" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="22" y="48" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="34" y="44" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="44" y="44" width="12" height="12" rx="2" fill="#005ab5" />
                    <rect x="64" y="44" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="76" y="48" width="8" height="6" rx="1" fill="#005ab5" />
                    <rect x="42" y="64" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="52" y="70" width="6" height="6" rx="1" fill="#005ab5" />
                    <rect x="42" y="80" width="8" height="8" rx="1" fill="#005ab5" />
                    <rect x="64" y="64" width="8" height="6" rx="1" fill="#005ab5" />
                    <rect x="78" y="72" width="6" height="8" rx="1" fill="#005ab5" />
                    <rect x="68" y="82" width="12" height="6" rx="1" fill="#005ab5" />
                </svg>
            </div>
        </div>

        <div class="signature-card">
            <div class="signature-kicker">اعتماد الطبيب المعالج والختم الإلكتروني</div>
            <div class="signature-name">{{ $doctor['name'] }}</div>
            <div class="signature-specialty">{{ $doctor['specialty'] }}</div>
            @if(!empty($doctor['license_no']))
                <div class="signature-license">ترخيص طبي: {{ $doctor['license_no'] }}</div>
            @endif
        </div>
    </div>

    <footer class="rx-footer">
        <div class="footer-right">
            <div>
                <strong>{{ $facility['name'] }}</strong> — {{ $facility['address'] }}
            </div>
            <div>
                @if(!empty($facility['phone']))
                    هاتف المنشأة: <span class="footer-mono">{{ $facility['phone'] }}</span> •
                @endif
                الطوارئ: <strong class="footer-mono">{{ $facility['emergency_phone'] }}</strong>
            </div>
        </div>
        <div class="footer-left">
            رمز الوصفة: <strong class="footer-mono" style="color: #475569;">{{ $code }}</strong>
        </div>
    </footer>
</div>

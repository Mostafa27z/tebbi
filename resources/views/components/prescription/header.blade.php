@props([
    'facility',
    'meta',
])

<header class="rx-header">
    <div class="facility-branding">
        <div class="facility-logo-container">
            @if(!empty($facility['logo_url']))
                <img
                    src="{{ $facility['logo_url'] }}"
                    alt="{{ $facility['name'] }}"
                    class="facility-logo-img"
                    onerror="this.onerror=null;this.src='/logo.webp';"
                >
            @else
                <img src="/logo.webp" alt="نَسَق خفَّاق" class="facility-logo-img">
            @endif
        </div>

        <div class="facility-details">
            <h1>{{ $facility['name'] }}</h1>

            @if(!empty($facility['branch_name']) || !empty($facility['group_name']))
                <div class="facility-branch">
                    @if(!empty($facility['branch_name']))
                        فرع: {{ $facility['branch_name'] }}
                    @endif
                    @if(!empty($facility['group_name']))
                        @if(!empty($facility['branch_name'])) • @endif {{ $facility['group_name'] }}
                    @endif
                </div>
            @endif

            @if(!empty($facility['moh_license_no']))
                <div class="facility-license-pill">
                    <span>ترخيص وزارة الصحة:</span>
                    <code>{{ $facility['moh_license_no'] }}</code>
                </div>
            @endif
        </div>
    </div>

    <div class="rx-meta-card">
        <div class="rx-code-row">
            <span class="rx-code-label">رقم الوصفة</span>
            <span class="rx-code-badge">{{ $meta['code'] }}</span>
        </div>
        <div class="rx-meta-line">
            <span class="rx-meta-key">تاريخ الإصدار</span>
            <span class="rx-meta-val">{{ $meta['issued_date'] }}</span>
        </div>
        <div class="rx-meta-line">
            <span class="rx-meta-key">وقت الإصدار</span>
            <span class="rx-meta-val">{{ $meta['issued_time'] }}</span>
        </div>
        @if(!empty($meta['booking_reference']))
            <div class="rx-meta-line">
                <span class="rx-meta-key">مرجع الموعد</span>
                <span class="rx-meta-val">{{ $meta['booking_reference'] }}</span>
            </div>
        @endif
    </div>
</header>

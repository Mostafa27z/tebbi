@props([
    'logoUrl' => null,
    'facilityName' => 'نَسَق خفَّاق',
])

<div class="rx-watermark">
    @if(!empty($logoUrl))
        <img
            src="{{ $logoUrl }}"
            alt="{{ $facilityName }}"
            class="rx-watermark-logo"
            onerror="this.style.display='none'"
        >
        <div class="rx-watermark-name">{{ $facilityName }}</div>
    @else
        <svg class="rx-watermark-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
            <path d="M3 21h18"></path>
            <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"></path>
            <path d="M10 9h4"></path>
            <path d="M12 7v4"></path>
        </svg>
        <div class="rx-watermark-name">{{ $facilityName }}</div>
    @endif
</div>

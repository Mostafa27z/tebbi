@props([
    'variant' => 'diagnosis',
    'title',
    'subtitle' => null,
    'content',
])

<section class="rx-callout rx-callout--{{ $variant }}">
    <div class="callout-head">
        <span class="callout-title">
            @if($variant === 'notes')
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            @else
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
            @endif
            <span>{{ $title }}</span>
        </span>
        @if($subtitle)
            <span class="callout-en">{{ $subtitle }}</span>
        @endif
    </div>
    <div class="callout-body">{{ $content }}</div>
</section>

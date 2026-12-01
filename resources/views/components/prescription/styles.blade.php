<style>
    :root {
        --brand: #005ab5;
        --brand-dark: #003b7a;
        --brand-soft: #eff6ff;
        --brand-border: #bfdbfe;
        --emerald: #059669;
        --emerald-soft: #ecfdf5;
        --amber: #d97706;
        --amber-soft: #fffbeb;
        --ink: #0f172a;
        --ink-secondary: #334155;
        --ink-muted: #64748b;
        --line: #e2e8f0;
        --surface: #f8fafc;
        --sheet: #ffffff;
    }

    * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
    }

    body {
        font-family: 'Tajawal', 'Cairo', system-ui, -apple-system, sans-serif;
        background: linear-gradient(180deg, #eef2f7 0%, #f8fafc 100%);
        color: var(--ink);
        direction: rtl;
        text-align: right;
        padding: 24px 14px 40px;
        font-size: 13px;
        line-height: 1.55;
        min-height: 100vh;
    }

    /* Non-Printable Top Toolbar */
    .no-print-toolbar {
        max-width: 840px;
        margin: 0 auto 18px;
        background: #ffffff;
        padding: 12px 18px;
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        box-shadow: 0 4px 18px rgba(15, 23, 42, 0.06);
        border: 1px solid var(--line);
    }

    .toolbar-title-group { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .toolbar-title { font-family: 'Cairo', sans-serif; font-weight: 800; font-size: 14px; color: var(--brand-dark); }
    .toolbar-pill {
        background: var(--emerald-soft);
        color: var(--emerald);
        border: 1px solid #a7f3d0;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
    }
    .toolbar-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

    .btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 9px 16px;
        font-size: 12.5px;
        font-weight: 700;
        border-radius: 11px;
        border: none;
        cursor: pointer;
        text-decoration: none;
        transition: all 0.15s ease;
        font-family: 'Cairo', 'Tajawal', sans-serif;
        white-space: nowrap;
    }
    .btn-primary { background: var(--brand); color: #ffffff; box-shadow: 0 2px 8px rgba(0, 90, 181, 0.22); }
    .btn-primary:hover { background: var(--brand-dark); }
    .btn-secondary { background: #f1f5f9; color: var(--ink-secondary); border: 1px solid #cbd5e1; }
    .btn-secondary:hover { background: #e2e8f0; }

    /* A4 Prescription Sheet */
    .rx-page {
        max-width: 840px;
        min-height: 1080px;
        margin: 0 auto;
        background: var(--sheet);
        border-radius: 20px;
        box-shadow: 0 18px 42px -12px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.04);
        position: relative;
        border: 1px solid #dbe4ef;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
    }
    .rx-top-accent { height: 7px; width: 100%; background: linear-gradient(90deg, #0f766e 0%, #005ab5 50%, #003b7a 100%); flex-shrink: 0; }
    .rx-inner { padding: 28px 36px 26px; position: relative; flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
    .rx-main { position: relative; z-index: 2; }

    /* Watermark — Clearly Identifiable Hospital Crest Centered in Body */
    .rx-watermark {
        position: absolute;
        top: 57%;
        left: 50%;
        transform: translate(-50%, -50%);
        opacity: 0.16;
        pointer-events: none;
        user-select: none;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        width: 340px;
        text-align: center;
    }
    .rx-watermark-logo {
        width: 240px;
        height: 240px;
        object-fit: contain;
        mix-blend-mode: multiply;
        border-radius: 28px;
    }
    .rx-watermark-icon { width: 200px; height: 200px; color: var(--brand-dark); }
    .rx-watermark-name {
        font-size: 20px;
        font-weight: 900;
        font-family: 'Cairo', sans-serif;
        color: var(--brand-dark);
        line-height: 1.3;
        letter-spacing: -0.2px;
    }

    /* Letterhead Header */
    .rx-header {
        display: flex;
        align-items: stretch;
        justify-content: space-between;
        gap: 20px;
        padding-bottom: 18px;
        margin-bottom: 20px;
        border-bottom: 2px solid var(--line);
        position: relative;
    }
    .rx-header::after { content: ''; position: absolute; bottom: -2px; right: 0; width: 140px; height: 2.5px; background: var(--brand); border-radius: 2px; }
    .facility-branding { display: flex; align-items: center; gap: 15px; min-width: 0; flex: 1; }
    .facility-logo-container {
        width: 74px;
        height: 74px;
        border-radius: 16px;
        background: #ffffff;
        border: 1.5px solid #dbeafe;
        box-shadow: 0 3px 10px rgba(0, 90, 181, 0.08);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 5px;
        flex-shrink: 0;
        overflow: hidden;
    }
    .facility-logo-img { width: 100%; height: 100%; object-fit: contain; border-radius: 10px; }
    .facility-details { min-width: 0; }
    .facility-details h1 { font-size: 19px; font-weight: 900; color: var(--brand-dark); font-family: 'Cairo', sans-serif; line-height: 1.3; margin-bottom: 3px; }
    .facility-branch { font-size: 12px; font-weight: 700; color: var(--ink-secondary); line-height: 1.45; }
    .facility-license-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        margin-top: 6px;
        padding: 2px 9px;
        border-radius: 999px;
        background: var(--surface);
        border: 1px solid var(--line);
        font-size: 10.5px;
        font-weight: 700;
        color: var(--ink-muted);
    }
    .facility-license-pill code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--ink-secondary); font-weight: 700; }

    /* Meta Card */
    .rx-meta-card {
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 14px;
        padding: 10px 14px;
        min-width: 215px;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 5px;
    }
    .rx-code-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 6px; border-bottom: 1px dashed #cbd5e1; margin-bottom: 2px; }
    .rx-code-label { font-size: 10.5px; font-weight: 800; color: var(--ink-muted); font-family: 'Cairo', sans-serif; }
    .rx-code-badge { background: var(--brand); color: #ffffff; padding: 2px 10px; border-radius: 7px; font-weight: 800; font-size: 12.5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.4px; }
    .rx-meta-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 11px; }
    .rx-meta-key { color: var(--ink-muted); font-weight: 700; }
    .rx-meta-val { color: var(--ink); font-weight: 800; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; direction: ltr; unicode-bidi: isolate; }

    /* Parties Grid */
    .info-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 18px; }
    .info-panel { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 13px 16px; }
    .info-panel-head { display: flex; align-items: center; gap: 7px; font-size: 11.5px; font-weight: 900; color: var(--brand-dark); font-family: 'Cairo', sans-serif; padding-bottom: 8px; margin-bottom: 10px; border-bottom: 1px solid var(--line); }
    .info-panel-head svg { color: var(--brand); flex-shrink: 0; }
    .info-kv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; }
    .kv-item { min-width: 0; }
    .kv-span-2 { grid-column: span 2; }
    .kv-label { display: block; font-size: 10px; font-weight: 700; color: var(--ink-muted); margin-bottom: 1px; }
    .kv-value { display: block; font-size: 12.5px; font-weight: 800; color: var(--ink); word-break: break-word; }
    .kv-value-strong { color: var(--brand-dark); font-family: 'Cairo', sans-serif; font-size: 13px; font-weight: 900; }
    .kv-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; direction: ltr; unicode-bidi: isolate; text-align: right; }

    /* Reusable Clinical Callouts */
    .rx-callout { border-radius: 12px; padding: 12px 16px; margin-bottom: 18px; }
    .rx-callout--diagnosis { background: #f8fbff; border: 1px solid #dbeafe; border-right: 4px solid var(--brand); }
    .rx-callout--notes { background: var(--amber-soft); border: 1px solid #fde68a; border-right: 4px solid var(--amber); margin-bottom: 22px; }
    .callout-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
    .callout-title { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 900; font-family: 'Cairo', sans-serif; }
    .rx-callout--diagnosis .callout-title { color: var(--brand-dark); }
    .rx-callout--notes .callout-title { color: #92400e; }
    .callout-en { font-size: 10px; font-weight: 700; color: var(--ink-muted); letter-spacing: 0.3px; }
    .callout-body { font-size: 13px; font-weight: 700; line-height: 1.6; color: var(--ink); }
    .rx-callout--notes .callout-body { color: #78350f; font-size: 12.5px; }

    /* Medications Table */
    .rx-section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
    .rx-title-wrap { display: flex; align-items: center; gap: 10px; }
    .rx-emblem {
        width: 36px; height: 36px; border-radius: 10px; background: var(--brand); color: #ffffff;
        display: inline-flex; align-items: center; justify-content: center;
        font-family: 'Times New Roman', Georgia, serif; font-size: 22px; font-weight: 700; line-height: 1; flex-shrink: 0;
        box-shadow: 0 2px 6px rgba(0, 90, 181, 0.2);
    }
    .rx-section-title { font-family: 'Cairo', sans-serif; font-size: 14px; font-weight: 900; color: var(--ink); display: block; line-height: 1.25; }
    .rx-section-sub { font-size: 10.5px; font-weight: 700; color: var(--ink-muted); }
    .rx-count-pill { padding: 3px 11px; border-radius: 999px; background: var(--brand-soft); color: var(--brand-dark); border: 1px solid var(--brand-border); font-size: 11px; font-weight: 800; font-family: 'Cairo', sans-serif; }
    .rx-table-wrap { border: 1px solid #cbd5e1; border-radius: 14px; overflow: hidden; margin-bottom: 18px; background: rgba(255, 255, 255, 0.45); }
    .rx-table { width: 100%; border-collapse: collapse; }
    .rx-table thead th { background: rgba(238, 244, 251, 0.78); color: var(--brand-dark); font-size: 11.5px; font-weight: 800; font-family: 'Cairo', sans-serif; padding: 11px 12px; text-align: right; border-bottom: 1.5px solid #cbd5e1; }
    .rx-table thead th .th-en { display: block; font-size: 9.5px; font-weight: 600; color: var(--ink-muted); font-family: 'Tajawal', sans-serif; margin-top: 1px; }
    .rx-table tbody td { padding: 13px 12px; border-bottom: 1px solid var(--line); vertical-align: middle; font-size: 12.5px; color: var(--ink-secondary); }
    .rx-table tbody tr:last-child td { border-bottom: none; }
    .rx-table tbody tr:nth-child(even) { background: rgba(248, 250, 252, 0.45); }
    .med-index { width: 24px; height: 24px; border-radius: 7px; background: var(--brand-soft); color: var(--brand-dark); font-weight: 900; font-size: 11.5px; display: inline-flex; align-items: center; justify-content: center; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .med-name { font-weight: 900; font-size: 13.5px; color: var(--ink); display: block; line-height: 1.35; }
    .med-dose-badge { display: inline-block; background: #f1f5f9; border: 1px solid #e2e8f0; color: var(--ink); font-weight: 800; font-size: 12px; padding: 2px 9px; border-radius: 7px; margin-bottom: 3px; }
    .med-freq { display: block; font-size: 11.5px; font-weight: 600; color: var(--ink-muted); line-height: 1.4; }
    .med-duration-pill { display: inline-block; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; font-weight: 800; font-size: 11.5px; padding: 3px 10px; border-radius: 8px; white-space: nowrap; }
    .med-instructions { font-size: 12px; font-weight: 600; color: var(--ink-secondary); line-height: 1.5; }
    .rx-empty-cell { text-align: center; padding: 24px 16px; background: #f8fafc; }
    .rx-empty-title { font-weight: 800; font-size: 13.5px; color: var(--brand); margin-bottom: 4px; font-family: 'Cairo', sans-serif; }
    .rx-empty-sub { font-size: 12px; color: var(--ink-muted); }

    /* Attestation & Footer */
    .rx-bottom-section { position: relative; z-index: 2; margin-top: auto; }
    .attestation-row { display: grid; grid-template-columns: 1.25fr 1fr; gap: 16px; padding-top: 18px; border-top: 1.5px dashed #cbd5e1; margin-bottom: 18px; align-items: stretch; }
    .official-seal-box { display: flex; align-items: center; justify-content: space-between; gap: 14px; background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 14px; padding: 12px 15px; }
    .seal-info { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
    .seal-icon-wrap { width: 36px; height: 36px; border-radius: 10px; background: #dcfce7; color: #15803d; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .seal-title { font-family: 'Cairo', sans-serif; font-size: 12.5px; font-weight: 900; color: #14532d; margin-bottom: 2px; }
    .seal-desc { font-size: 10.5px; color: #166534; line-height: 1.5; font-weight: 600; }
    .qr-box { width: 58px; height: 58px; background: #ffffff; border: 1px solid #bbf7d0; border-radius: 10px; padding: 4px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .qr-box svg { width: 100%; height: 100%; }
    .signature-card { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 12px 16px; display: flex; flex-direction: column; justify-content: center; text-align: center; }
    .signature-kicker { font-size: 10px; font-weight: 800; color: var(--ink-muted); margin-bottom: 4px; }
    .signature-name { font-family: 'Cairo', sans-serif; font-size: 15px; font-weight: 900; color: var(--ink); line-height: 1.3; }
    .signature-specialty { font-size: 11.5px; font-weight: 700; color: var(--brand); margin-top: 1px; }
    .signature-license { display: inline-block; margin: 6px auto 0; padding: 2px 10px; border-radius: 999px; background: #ffffff; border: 1px solid var(--line); font-size: 10.5px; font-weight: 700; color: var(--ink-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }

    .rx-footer { padding-top: 12px; border-top: 1.5px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 14px; font-size: 10.5px; color: var(--ink-muted); }
    .footer-right { display: flex; flex-direction: column; gap: 2px; }
    .footer-right strong { color: var(--ink-secondary); font-weight: 800; }
    .footer-mono { direction: ltr; unicode-bidi: isolate; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; }
    .footer-left { text-align: left; font-size: 10px; color: #94a3b8; flex-shrink: 0; }

    /* Mobile Responsive */
    @media (max-width: 680px) {
        body { padding: 10px 8px 28px; }
        .no-print-toolbar { flex-direction: column; align-items: stretch; padding: 12px; }
        .toolbar-actions { width: 100%; }
        .toolbar-actions .btn { flex: 1; }
        .rx-inner { padding: 18px 14px 16px; }
        .rx-page { min-height: auto; border-radius: 16px; }
        .rx-header { flex-direction: column; gap: 12px; }
        .rx-meta-card { width: 100%; min-width: 0; }
        .info-grid-2 { grid-template-columns: 1fr; }
        .rx-table-wrap { overflow-x: auto; }
        .rx-table { min-width: 540px; }
        .attestation-row { grid-template-columns: 1fr; }
        .rx-footer { flex-direction: column; align-items: flex-start; gap: 6px; }
        .footer-left { text-align: right; }
    }

    /* A4 Print */
    @media print {
        body { background: #ffffff !important; padding: 0 !important; min-height: auto !important; }
        .no-print-toolbar { display: none !important; }
        .rx-page { box-shadow: none !important; border: none !important; border-radius: 0 !important; max-width: 100% !important; min-height: 268mm !important; }
        .rx-inner { padding: 18px 20px 14px !important; }
        @page { size: A4 portrait; margin: 10mm; }
    }
</style>

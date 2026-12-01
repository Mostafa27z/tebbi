<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title') - نَسَق خفَّاق</title>
    <!-- Favicon & App Icons -->
    <link rel="icon" type="image/x-icon" href="/favicon.ico?v=2">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=2">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=2">
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=2">
    <link rel="icon" type="image/svg+xml" href="/logo.svg?v=2">
    <link rel="shortcut icon" href="/favicon.ico?v=2">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
    <link rel="manifest" href="/site.webmanifest">
    <meta name="theme-color" content="#005ab5">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #005ab5;
            --primary-dark: #004a94;
            --bg-page: #f8fafc;
            --text-main: #0f172a;
            --text-muted: #64748b;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: 'Tajawal', 'Cairo', sans-serif;
            background-color: var(--bg-page);
            color: var(--text-main);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            direction: rtl;
            text-align: right;
            position: relative;
            overflow-x: hidden;
        }
        .header {
            max-width: 1200px;
            margin: 0 auto;
            width: 100%;
            padding: 20px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid #e2e8f0;
        }
        .branding {
            display: flex;
            align-items: center;
            gap: 12px;
            text-decoration: none;
        }
        .branding img {
            height: 52px;
            width: auto;
            max-width: 220px;
            object-fit: contain;
        }
        .brand-slogan {
            font-size: 11px;
            font-weight: 700;
            color: var(--text-muted);
            border-right: 2px solid #e2e8f0;
            padding-right: 12px;
            margin-right: 6px;
        }
        .main-container {
            max-width: 760px;
            margin: auto;
            padding: 40px 20px;
            text-align: center;
            width: 100%;
        }
        .code-display {
            font-family: monospace;
            font-size: 96px;
            font-weight: 900;
            color: #cbd5e1;
            line-height: 1;
            margin-bottom: 10px;
            letter-spacing: -3px;
        }
        .badge {
            display: inline-block;
            padding: 6px 16px;
            border-radius: 9999px;
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 20px;
            font-family: monospace;
        }
        .badge-blue { background: #eff6ff; color: #005ab5; border: 1px solid #bfdbfe; }
        .badge-amber { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
        .badge-red { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
        .badge-purple { background: #faf5ff; color: #7e22ce; border: 1px solid #e9d5ff; }
        .badge-teal { background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; }
        
        .title {
            font-family: 'Cairo', sans-serif;
            font-size: 26px;
            font-weight: 900;
            color: #0f172a;
            margin-bottom: 6px;
            line-height: 1.3;
        }
        .subtitle {
            font-size: 13px;
            color: var(--text-muted);
            margin-bottom: 16px;
            font-family: monospace;
            direction: ltr;
        }
        .description {
            font-size: 14px;
            color: #475569;
            line-height: 1.7;
            max-width: 580px;
            margin: 0 auto 32px auto;
        }
        .actions-group {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 12px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 12px 24px;
            border-radius: 14px;
            font-size: 13px;
            font-weight: 700;
            text-decoration: none;
            cursor: pointer;
            transition: all 0.2s;
            border: none;
            font-family: inherit;
        }
        .btn-primary {
            background-color: var(--primary);
            color: #ffffff;
            box-shadow: 0 4px 12px rgba(0, 90, 181, 0.2);
        }
        .btn-primary:hover {
            background-color: var(--primary-dark);
            transform: translateY(-1px);
        }
        .btn-secondary {
            background-color: #ffffff;
            color: #334155;
            border: 1px solid #cbd5e1;
        }
        .btn-secondary:hover {
            background-color: #f1f5f9;
        }
        .footer {
            max-width: 1200px;
            margin: 0 auto;
            width: 100%;
            padding: 16px 24px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            font-size: 12px;
            color: var(--text-muted);
        }
    </style>
</head>
<body>
    <header class="header">
        <a href="/" class="branding">
            <img src="/logo.webp" alt="نَسَق خفَّاق">
            <div class="brand-slogan">تنظيم أذكى وإنجاز أسرع.</div>
        </a>
        <div>
            <a href="/" class="btn btn-secondary" style="padding: 8px 16px; font-size: 12px;">الرئيسية</a>
        </div>
    </header>

    <main class="main-container">
        <div class="code-display">@yield('code')</div>
        <div class="badge @yield('badge-class')">@yield('badge')</div>
        <h1 class="title">@yield('message')</h1>
        <p class="description">@yield('description')</p>

        <div class="actions-group">
            <a href="/" class="btn btn-primary">العودة للرئيسية</a>
            <button onclick="window.history.back()" class="btn btn-secondary">الصفحة السابقة</button>
            <button onclick="window.location.reload()" class="btn btn-secondary">إعادة تحميل</button>
        </div>
    </main>

    <footer class="footer">
        © {{ date('Y') }} نَسَق خفَّاق (Nasaq Khaffaq). كافة الحقوق محفوظة.
    </footer>
</body>
</html>

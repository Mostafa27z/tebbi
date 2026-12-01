<!DOCTYPE html>
<html lang="ar" dir="rtl">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'نَسَق خفَّاق - تنظيم أذكى وإنجاز أسرع.') }}</title>

        <!-- Favicon & App Icons -->
        <link rel="icon" type="image/x-icon" href="/favicon.ico?v=2">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=2">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=2">
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=2">
        <link rel="icon" type="image/svg+xml" href="/logo.svg?v=2">
        <link rel="shortcut icon" href="/favicon.ico?v=2">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
        <link rel="manifest" href="/site.webmanifest">
        
        <!-- PWA & Mobile Meta Tags -->
        <meta name="theme-color" content="#005ab5">
        <meta name="msapplication-TileColor" content="#005ab5">
        <meta name="msapplication-TileImage" content="/icon-192.png">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="default">
        <meta name="apple-mobile-web-app-title" content="نَسَق خفَّاق">
        <meta name="application-name" content="نَسَق خفَّاق">

        <!-- Social Share & Open Graph -->
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="نَسَق خفَّاق">
        <meta property="og:title" content="نَسَق خفَّاق - تنظيم أذكى وإنجاز أسرع">
        <meta property="og:description" content="منصة طبية متكاملة لإدارة العيادات، تنظيم طوابير الانتظار، حجز المواعيد والربط الرقمي">
        <meta property="og:image" content="{{ asset('icon-512.png') }}">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:image" content="{{ asset('icon-512.png') }}">

        <!-- Google Fonts: Cairo & Tajawal -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
        
        <!-- Google Material Symbols -->
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" rel="stylesheet">

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-tajawal bg-[#f7f9fb] text-[#191c1e] antialiased selection:bg-[#005ab5] selection:text-white">
        @inertia
    </body>
</html>

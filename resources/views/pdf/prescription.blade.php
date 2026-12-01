<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>روشتة طبية معتمدة - {{ $rx['meta']['code'] }} - {{ $rx['facility']['name'] }}</title>
    <link rel="icon" type="image/x-icon" href="/favicon.ico">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800;900&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
    <x-prescription.styles />
</head>
<body>
    <x-prescription.toolbar />

    <div class="rx-page">
        <div class="rx-top-accent"></div>

        <div class="rx-inner">
            <x-prescription.watermark
                :logo-url="$rx['facility']['logo_url']"
                :facility-name="$rx['facility']['name']"
            />

            <div class="rx-main">
                <x-prescription.header
                    :facility="$rx['facility']"
                    :meta="$rx['meta']"
                />

                <x-prescription.parties-grid
                    :patient="$rx['patient']"
                    :doctor="$rx['doctor']"
                />

                @if($rx['diagnosis'])
                    <x-prescription.callout
                        variant="diagnosis"
                        title="التشخيص السريري المعتمد"
                        subtitle="Clinical Diagnosis"
                        :content="$rx['diagnosis']"
                    />
                @endif

                <x-prescription.medications-table
                    :medications="$rx['medications']"
                />

                @if($rx['doctor_notes'])
                    <x-prescription.callout
                        variant="notes"
                        title="إرشادات وتعليمات الطبيب للمريض"
                        subtitle="Doctor Advice & Instructions"
                        :content="$rx['doctor_notes']"
                    />
                @endif
            </div>

            <x-prescription.footer-attestation
                :doctor="$rx['doctor']"
                :facility="$rx['facility']"
                :code="$rx['meta']['code']"
            />
        </div>
    </div>
</body>
</html>

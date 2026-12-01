import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Home,
    ArrowRight,
    RefreshCw,
    ShieldAlert,
    AlertTriangle,
    FileQuestion,
    Clock,
    ServerCrash,
    Copy,
    Check,
    LifeBuoy,
    Calendar,
    Stethoscope,
    ChevronLeft,
} from 'lucide-react';

export interface ErrorViewProps {
    status: number;
    message?: string;
    details?: string;
    requestId?: string;
    timestamp?: string;
}

interface ErrorConfig {
    badge: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    colorScheme: {
        badgeBg: string;
        badgeText: string;
        badgeBorder: string;
        iconBg: string;
        iconText?: string;
        accentRing: string;
        primaryBtn: string;
    };
    suggestedActions: Array<{
        label: string;
        href?: string;
        onClick?: () => void;
        variant: 'primary' | 'secondary';
        icon: React.ReactNode;
    }>;
}

const ERROR_CONFIGS: Record<number, ErrorConfig> = {
    404: {
        badge: 'رمز الخطأ 404 • الصفحة غير موجودة',
        title: 'عذراً! الصفحة التي تبحث عنها غير موجودة',
        description:
            'يبدو أن الرابط الذي حاولت الوصول إليه قد تم نقله أو حذفه، أو أن العنوان الذي كتبته غير دقيق. يمكنك الرجوع للصفحة الرئيسية أو استعراض العيادات المتاحة.',
        icon: <FileQuestion className="w-10 h-10 sm:w-12 sm:h-12" />,
        colorScheme: {
            badgeBg: 'bg-blue-50',
            badgeText: 'text-[#005ab5]',
            badgeBorder: 'border-blue-200/80',
            iconBg: 'bg-blue-50 text-[#005ab5] border border-blue-100',
            iconText: 'text-[#005ab5]',
            accentRing: 'ring-blue-100/60',
            primaryBtn: 'bg-[#005ab5] text-white hover:bg-[#004a94]',
        },
        suggestedActions: [
            {
                label: 'العودة للرئيسية',
                href: '/',
                variant: 'primary',
                icon: <Home className="w-4 h-4" />,
            },
            {
                label: 'الصفحة السابقة',
                onClick: () => window.history.back(),
                variant: 'secondary',
                icon: <ArrowRight className="w-4 h-4" />,
            },
        ],
    },
    403: {
        badge: 'رمز الخطأ 403 • وصول غير مصرح به',
        title: 'غير مصرح لك بالوصول إلى هذه الصفحة',
        description:
            'حسابك الحالي لا يمتلك الصلاحيات الكافية لاستعراض هذه الصفحة. يرجى التأكد من تسجيل الدخول بالحساب المعتمد أو مراجعة إدارة المنشأة.',
        icon: <ShieldAlert className="w-10 h-10 sm:w-12 sm:h-12" />,
        colorScheme: {
            badgeBg: 'bg-amber-50',
            badgeText: 'text-amber-800',
            badgeBorder: 'border-amber-200/80',
            iconBg: 'bg-amber-50 text-amber-700 border border-amber-100',
            iconText: 'text-amber-700',
            accentRing: 'ring-amber-100/60',
            primaryBtn: 'bg-[#005ab5] text-white hover:bg-[#004a94]',
        },
        suggestedActions: [
            {
                label: 'العودة للرئيسية',
                href: '/',
                variant: 'primary',
                icon: <Home className="w-4 h-4" />,
            },
            {
                label: 'تسجيل الدخول بحساب آخر',
                href: '/login',
                variant: 'secondary',
                icon: <ArrowRight className="w-4 h-4" />,
            },
        ],
    },
    419: {
        badge: 'رمز الخطأ 419 • انتهاء صلاحية الجلسة',
        title: 'انتهت صلاحية جلسة العمل',
        description:
            'لحماية خصوصيتك وبياناتك الطبية، انتهت مدة صلاحية الجلسة بسبب عدم النشاط لفترة. يرجى تحديث الصفحة لمتابعة استخدام المنصة بأمان.',
        icon: <Clock className="w-10 h-10 sm:w-12 sm:h-12" />,
        colorScheme: {
            badgeBg: 'bg-purple-50',
            badgeText: 'text-purple-800',
            badgeBorder: 'border-purple-200/80',
            iconBg: 'bg-purple-50 text-purple-700 border border-purple-100',
            iconText: 'text-purple-700',
            accentRing: 'ring-purple-100/60',
            primaryBtn: 'bg-[#005ab5] text-white hover:bg-[#004a94]',
        },
        suggestedActions: [
            {
                label: 'تحديث الصفحة والمتابعة',
                onClick: () => window.location.reload(),
                variant: 'primary',
                icon: <RefreshCw className="w-4 h-4" />,
            },
            {
                label: 'العودة للرئيسية',
                href: '/',
                variant: 'secondary',
                icon: <Home className="w-4 h-4" />,
            },
        ],
    },
    500: {
        badge: 'رمز الخطأ 500 • خطأ غير متوقع في الخادم',
        title: 'نعتذر منك، حدث خطأ غير متوقع في الخادم',
        description:
            'واجه الخادم مشكلة تقنية طارئة أثناء معالجة طلبك. تم تسجيل البلاغ لدى فريق الدعم الفني لمراجعته وحله فوراً. يرجى إعادة المحاولة بعد لحظات.',
        icon: <ServerCrash className="w-10 h-10 sm:w-12 sm:h-12" />,
        colorScheme: {
            badgeBg: 'bg-rose-50',
            badgeText: 'text-rose-800',
            badgeBorder: 'border-rose-200/80',
            iconBg: 'bg-rose-50 text-rose-700 border border-rose-100',
            iconText: 'text-rose-700',
            accentRing: 'ring-rose-100/60',
            primaryBtn: 'bg-[#005ab5] text-white hover:bg-[#004a94]',
        },
        suggestedActions: [
            {
                label: 'إعادة المحاولة الآن',
                onClick: () => window.location.reload(),
                variant: 'primary',
                icon: <RefreshCw className="w-4 h-4" />,
            },
            {
                label: 'العودة للرئيسية',
                href: '/',
                variant: 'secondary',
                icon: <Home className="w-4 h-4" />,
            },
        ],
    },
    503: {
        badge: 'رمز الخطأ 503 • المنصة قيد الصيانة',
        title: 'المنصة قيد الصيانة الدورية المجدولة',
        description:
            'نقوم حالياً بإجراء تحديثات وتحسينات دورية على أنظمة المنصة لضمان تقديم أعلى جودة وأسرع أداء ممكن. سنعود للعمل بكامل طاقتنا في أقرب وقت.',
        icon: <AlertTriangle className="w-10 h-10 sm:w-12 sm:h-12" />,
        colorScheme: {
            badgeBg: 'bg-teal-50',
            badgeText: 'text-teal-800',
            badgeBorder: 'border-teal-200/80',
            iconBg: 'bg-teal-50 text-teal-700 border border-teal-100',
            iconText: 'text-teal-700',
            accentRing: 'ring-teal-100/60',
            primaryBtn: 'bg-[#005ab5] text-white hover:bg-[#004a94]',
        },
        suggestedActions: [
            {
                label: 'إعادة التحقق من الحالة',
                onClick: () => window.location.reload(),
                variant: 'primary',
                icon: <RefreshCw className="w-4 h-4" />,
            },
            {
                label: 'العودة للرئيسية',
                href: '/',
                variant: 'secondary',
                icon: <Home className="w-4 h-4" />,
            },
        ],
    },
};

export const ErrorView: React.FC<ErrorViewProps> = ({
    status = 404,
    message,
    details,
    requestId,
    timestamp,
}) => {
    const [copied, setCopied] = useState(false);
    const statusCode = Number(status) || 404;
    const config = ERROR_CONFIGS[statusCode] || ERROR_CONFIGS[404];

    // Ensure titles and descriptions are clean Arabic, discarding raw English exception dumps
    const displayTitle = React.useMemo(() => {
        if (!message || !message.trim()) return config.title;
        const trimmed = message.trim();
        if (/[\u0600-\u06FF]/.test(trimmed)) return trimmed;
        return config.title;
    }, [message, config.title]);

    const displayDescription = React.useMemo(() => {
        if (!details || !details.trim()) return config.description;
        const trimmed = details.trim();
        if (/[\u0600-\u06FF]/.test(trimmed)) return trimmed;
        return config.description;
    }, [details, config.description]);

    const generatedRequestId = requestId || `req_${Math.random().toString(36).substring(2, 10)}`;

    const handleCopyRequestId = () => {
        navigator.clipboard.writeText(generatedRequestId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div
            className="min-h-screen bg-gradient-to-b from-white via-slate-50/70 to-blue-50/20 text-slate-900 font-['Tajawal'] flex flex-col justify-between selection:bg-[#005ab5] selection:text-white relative overflow-hidden"
            dir="rtl"
        >
            <Head title={`${config.title} (${statusCode}) | نَسَق خفَّاق`} />

            {/* Subtle background ambient decorations (White/Blue medical brand palette) */}
            <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
            <div className="absolute bottom-10 left-1/4 w-[400px] h-[400px] bg-sky-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
            <div
                className="absolute inset-0 opacity-[0.025] pointer-events-none -z-10"
                style={{
                    backgroundImage: `radial-gradient(#005ab5 1px, transparent 1px)`,
                    backgroundSize: '24px 24px',
                }}
            />

            {/* Clean White Top Header */}
            <header className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 w-full flex items-center justify-between border-b border-slate-100 bg-white/80 backdrop-blur-md">
                <Link href="/" className="flex items-center gap-3.5 group py-1">
                    <img
                        src="/logo.webp"
                        alt="نَسَق خفَّاق"
                        className="h-11 sm:h-13 w-auto max-w-[200px] sm:max-w-[240px] object-contain transition-transform group-hover:scale-105 duration-200 drop-shadow-xs"
                    />
                    <div className="hidden sm:flex flex-col border-r-2 border-slate-200 pr-3 mr-1">
                        <span className="text-[11px] font-bold text-slate-500 font-['Tajawal'] leading-tight">
                            تنظيم أذكى وإنجاز أسرع.
                        </span>
                    </div>
                </Link>

                <div className="flex items-center gap-2.5">
                    <Link
                        href="/"
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#005ab5] hover:bg-blue-50/60 border border-slate-200/80 transition-all flex items-center gap-1.5 shadow-2xs"
                    >
                        <Home className="w-4 h-4 text-slate-500" />
                        <span>الرئيسية</span>
                    </Link>

                    <a
                        href="mailto:support@nasaq-khaffaq.com"
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#005ab5] hover:bg-blue-50/60 border border-slate-200/80 transition-all flex items-center gap-1.5 shadow-2xs"
                    >
                        <LifeBuoy className="w-4 h-4 text-slate-500" />
                        <span className="hidden sm:inline">الدعم الفني</span>
                    </a>
                </div>
            </header>

            {/* Main Error Container */}
            <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 w-full text-center flex-1 flex flex-col items-center justify-center">
                {/* Hero Status Code Watermark with Centered Badge Icon */}
                <div className="relative mb-3 select-none">
                    <span className="font-mono font-black text-8xl sm:text-9xl tracking-tight text-slate-200/80 block leading-none select-none">
                        {statusCode}
                    </span>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div
                            className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl ${config.colorScheme.iconBg} ring-8 ${config.colorScheme.accentRing} shadow-xl shadow-blue-900/5 flex items-center justify-center transition-transform hover:scale-105 duration-300`}
                        >
                            {config.icon}
                        </div>
                    </div>
                </div>

                {/* Status Badge */}
                <div
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border ${config.colorScheme.badgeBg} ${config.colorScheme.badgeText} ${config.colorScheme.badgeBorder} mb-4 shadow-2xs`}
                >
                    <span>{config.badge}</span>
                </div>

                {/* Primary Arabic Title */}
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 font-['Cairo'] tracking-tight mb-3 leading-tight">
                    {displayTitle}
                </h1>

                {/* Detailed Friendly Description */}
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed mb-8">
                    {displayDescription}
                </p>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md mb-8">
                    {config.suggestedActions.map((action, idx) => {
                        const baseClass =
                            'px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-sm';

                        if (action.href) {
                            return (
                                <Link
                                    key={idx}
                                    href={action.href}
                                    className={`${baseClass} ${
                                        action.variant === 'primary'
                                            ? `${config.colorScheme.primaryBtn} shadow-md shadow-blue-600/20`
                                            : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                                    }`}
                                >
                                    {action.icon}
                                    <span>{action.label}</span>
                                </Link>
                            );
                        }

                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={action.onClick}
                                className={`${baseClass} ${
                                    action.variant === 'primary'
                                        ? `${config.colorScheme.primaryBtn} shadow-md shadow-blue-600/20`
                                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                                }`}
                            >
                                {action.icon}
                                <span>{action.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Quick Helpful Destinations (Like top modern platforms) */}
                <div className="pt-6 border-t border-slate-200/60 w-full max-w-md">
                    <p className="text-xs font-bold text-slate-400 mb-3">
                        قد يهمك أيضاً استعراض:
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-right">
                        <Link
                            href="/doctors"
                            className="p-2.5 rounded-xl bg-white border border-slate-200/70 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-bold text-slate-700 flex items-center justify-between transition-colors shadow-2xs group"
                        >
                            <span className="flex items-center gap-2">
                                <Stethoscope className="w-4 h-4 text-[#005ab5]" />
                                <span>حجز موعد مع طبيب</span>
                            </span>
                            <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-[-2px] transition-transform" />
                        </Link>

                        <Link
                            href="/specialties"
                            className="p-2.5 rounded-xl bg-white border border-slate-200/70 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-bold text-slate-700 flex items-center justify-between transition-colors shadow-2xs group"
                        >
                            <span className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-[#006b5c]" />
                                <span>الأقسام والعيادات</span>
                            </span>
                            <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-[-2px] transition-transform" />
                        </Link>
                    </div>
                </div>

                {/* Server Error Reference ID (Quietly visible only on 500/503 for support purposes) */}
                {(statusCode === 500 || statusCode === 503) && (
                    <div className="mt-6 flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                        <span>معرف البلاغ للمتابعة:</span>
                        <code className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-bold">
                            {generatedRequestId}
                        </code>
                        <button
                            type="button"
                            onClick={handleCopyRequestId}
                            className="text-slate-500 hover:text-[#005ab5] transition-colors p-1"
                            title="نسخ المعرف"
                        >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                    </div>
                )}
            </main>

            {/* Clean Platform Footer */}
            <footer className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 w-full border-t border-slate-200/80 bg-white/70 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 text-center sm:text-right">
                <p>© {new Date().getFullYear()} منصة نَسَق خفَّاق (Nasaq Khaffaq). كافة الحقوق محفوظة.</p>
                <div className="flex items-center gap-4 text-xs font-medium">
                    <Link href="/" className="hover:text-[#005ab5] transition-colors">
                        الرئيسية
                    </Link>
                    <Link href="/about" className="hover:text-[#005ab5] transition-colors">
                        عن المنصة
                    </Link>
                    <Link href="/doctors" className="hover:text-[#005ab5] transition-colors">
                        الأطباء
                    </Link>
                    <Link href="/specialties" className="hover:text-[#005ab5] transition-colors">
                        العيادات
                    </Link>
                </div>
            </footer>
        </div>
    );
};

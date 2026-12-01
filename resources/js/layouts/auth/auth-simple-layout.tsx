import AppLogoIcon from '@/components/app-logo-icon';
import { Link } from '@inertiajs/react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    return (
        <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
            <div className="w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link href={route('home')} className="flex flex-col items-center gap-2 group">
                            <img
                                src="/logo.webp"
                                alt="نَسَق خفَّاق"
                                className="h-20 sm:h-24 w-auto max-w-[300px] sm:max-w-[340px] object-contain transition-transform group-hover:scale-105 duration-300 drop-shadow-sm"
                            />
                            <span className="text-xs font-bold text-slate-500 font-['Tajawal']">
                                تنظيم أذكى وإنجاز أسرع.
                            </span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="text-xl font-medium">{title}</h1>
                            <p className="text-muted-foreground text-center text-sm">{description}</p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}

import AppLogoIcon from '@/components/app-logo-icon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from '@inertiajs/react';

export default function AuthCardLayout({
    children,
    title,
    description,
}: {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}) {
    return (
        <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
            <div className="flex w-full max-w-md flex-col gap-6">
                <Link href={route('home')} className="flex flex-col items-center justify-center self-center group">
                    <img
                        src="/logo.webp"
                        alt="نَسَق خفَّاق"
                        className="h-20 sm:h-24 w-auto max-w-[300px] sm:max-w-[340px] object-contain transition-transform group-hover:scale-105 duration-300 drop-shadow-sm"
                    />
                    <span className="mt-1 text-xs font-bold text-slate-500 font-['Tajawal']">
                        تنظيم أذكى وإنجاز أسرع.
                    </span>
                </Link>

                <div className="flex flex-col gap-6">
                    <Card className="rounded-xl">
                        <CardHeader className="px-10 pt-8 pb-0 text-center">
                            <CardTitle className="text-xl">{title}</CardTitle>
                            <CardDescription>{description}</CardDescription>
                        </CardHeader>
                        <CardContent className="px-10 py-8">{children}</CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

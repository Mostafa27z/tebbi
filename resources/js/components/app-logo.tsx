export default function AppLogo() {
    return (
        <div className="flex items-center py-1">
            <img
                src="/logo.webp"
                alt="نَسَق خفَّاق"
                width={150}
                height={44}
                fetchPriority="high"
                className="h-10 sm:h-11 w-auto max-w-[170px] object-contain drop-shadow-xs"
            />
        </div>
    );
}

import { ImgHTMLAttributes } from 'react';

export default function AppLogoIcon({ className, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
    return (
        <img
            src="/icon-192.png"
            alt="نَسَق خفَّاق"
            className={className || 'h-10 w-10 object-contain rounded-xl'}
            {...props}
        />
    );
}

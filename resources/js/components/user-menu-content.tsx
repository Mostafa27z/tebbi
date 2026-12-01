import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { type User } from '@/types';
import { Link } from '@inertiajs/react';
import { LogOut, Settings } from 'lucide-react';

interface UserMenuContentProps {
    user: User;
}

export function UserMenuContent({ user }: UserMenuContentProps) {
    const cleanup = useMobileNavigation();

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                    <Link className="block w-full text-right" href={route('profile.edit')} as="button" prefetch onClick={cleanup}>
                        <Settings className="ml-2 w-4 h-4 inline-block" />
                        <span>الإعدادات والملف الشخصي</span>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link className="block w-full text-right text-rose-600 hover:text-rose-700" method="post" href={route('logout')} as="button" onClick={cleanup}>
                    <LogOut className="ml-2 w-4 h-4 inline-block" />
                    <span>تسجيل الخروج</span>
                </Link>
            </DropdownMenuItem>
        </>
    );
}

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/user-context';
import { UserMenu } from '@/components/user-menu';

const AUTH_ROUTES = new Set(['/login', '/signup']);

export function Header() {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  const isAuthRoute = AUTH_ROUTES.has(pathname);
  const isMinimalHeader = isAuthRoute || (!isLoading && !user);
  const logoHref = isMinimalHeader ? '/login' : '/';

  const navItems =
    user?.role === 'ADMIN'
      ? [
          { href: '/', label: 'Dasbor Karyawan' },
          { href: '/admin', label: 'Admin HR' },
        ]
      : [{ href: '/', label: 'Dasbor Karyawan' }];

  return (
    <header className="apple-header-glass sticky top-0 z-40 border-b border-[#E5E5EA]/90">
      <div
        className={cn(
          'mx-auto flex w-full max-w-[1120px] px-4 py-3 sm:px-6',
          isMinimalHeader
            ? 'items-center justify-between'
            : 'flex-col gap-3 md:flex-row md:items-center md:justify-between'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 md:justify-start md:gap-6">
          <Link
            href={logoHref}
            className="inline-flex items-center gap-2.5 min-h-11 rounded-xl px-1.5 -ml-1.5 text-[#1D1D1F] select-none touch-manipulation transition-[background-color,color,transform] duration-100 ease-out hover:bg-[#F5F5F7]/70 active:scale-[0.97]"
          >
            <Image
              src="/brand/digidreams-icon.png"
              alt="Logo DigiDreams"
              width={32}
              height={32}
              priority
              className="h-8 w-8 shrink-0 rounded-lg"
            />
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                DigiDreams
              </span>
              <span className="text-xs font-medium text-[#6E6E73]">
                Mini-HRIS
              </span>
            </div>
          </Link>

          {!isMinimalHeader && user ? (
            <nav
              aria-label="Navigasi utama"
              className="flex flex-wrap items-center gap-1"
            >
              {navItems.map((item) => {
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'inline-flex items-center justify-center min-h-11 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap select-none touch-manipulation transition-[background-color,color,transform] duration-100 ease-out active:scale-[0.97]',
                      isActive
                        ? 'bg-[#EEF4FF] text-[#0C47BD]'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>

        {!isMinimalHeader ? (
          <div className="flex items-center justify-end">
            <UserMenu />
          </div>
        ) : null}
      </div>
    </header>
  );
}

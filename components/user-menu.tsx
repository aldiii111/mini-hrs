'use client';

import * as React from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Skeleton,
} from '@/components/ui';
import { useAuth } from '@/components/user-context';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserMenu() {
  const { user, isLoading, logout } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = React.useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setOpen(false);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Memuat akun pengguna"
        className="w-full sm:w-60"
      >
        <Skeleton className="h-11 w-full rounded-xl" />
        <span className="sr-only">Memuat akun pengguna...</span>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const initials = getInitials(user.name);
  const roleLabel = user.role === 'ADMIN' ? 'HR Admin' : 'Karyawan';
  const badgeVariant = user.role === 'ADMIN' ? 'accent' : 'neutral';

  return (
    <div className="w-full sm:w-auto">
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          aria-label={`Menu akun: ${user.name} (${user.employeeCode})`}
          className={cn(
            'flex items-center justify-between gap-2.5 min-h-11 w-full sm:w-auto sm:min-w-[15rem] max-w-full rounded-xl border border-[#86868B] bg-[#FFFFFF] px-3 py-1.5 text-left select-none touch-manipulation transition-[background-color,border-color,box-shadow,transform] duration-100 ease-out',
            'hover:bg-[#F5F5F7] active:bg-[#EBEBF0] active:scale-[0.97]',
            open && 'border-[#1664FE] ring-2 ring-[#1664FE]/20'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C7DBFF] bg-[#EEF4FF] text-xs font-semibold tracking-tight text-[#0C47BD]"
              aria-hidden="true"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium text-[#1D1D1F]">
                  {user.name}
                </span>
                <Badge variant={badgeVariant} className="px-1.5 py-0 text-[0.6875rem]">
                  {roleLabel}
                </Badge>
              </div>
              <p className="truncate text-xs text-[#6E6E73] tabular-nums">
                {user.employeeCode} - {user.departmentName}
              </p>
            </div>
          </div>
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-[#6E6E73] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
              open && 'rotate-180'
            )}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Akun Aktif</DropdownMenuLabel>
            <div className="flex items-start gap-3 px-2.5 py-2">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C7DBFF] bg-[#EEF4FF] text-sm font-semibold tracking-tight text-[#0C47BD]"
                aria-hidden="true"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-[#1D1D1F]">
                    {user.name}
                  </p>
                  <Badge variant={badgeVariant}>{roleLabel}</Badge>
                </div>
                <p className="truncate text-xs text-[#6E6E73] tabular-nums">
                  {user.employeeCode} - {user.departmentName}
                </p>
                <p className="truncate text-xs text-[#6E6E73]">{user.email}</p>
              </div>
            </div>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            disabled={isLoggingOut}
            onClick={() => void handleLogout()}
            className="font-medium text-[#C62828] data-[highlighted]:bg-[#FEECEC] data-[highlighted]:text-[#9E1C1C]"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

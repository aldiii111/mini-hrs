'use client';

import * as React from 'react';
import { ChevronDown, RefreshCw, ShieldCheck, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Skeleton,
} from '@/components/ui';
import { useActiveEmployee } from '@/components/user-context';

export function UserSwitcher() {
  const {
    employees,
    activeEmployee,
    setActiveEmployeeId,
    isLoading,
    error,
    refreshEmployees,
  } = useActiveEmployee();

  const [open, setOpen] = React.useState(false);

  if (isLoading) {
    return (
      <div role="status" aria-busy="true" aria-label="Memuat daftar karyawan" className="w-full sm:w-60">
        <Skeleton className="h-11 w-full rounded-xl" />
        <span className="sr-only">Memuat daftar karyawan...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Button
        type="button"
        variant="danger"
        size="sm"
        onClick={() => void refreshEmployees()}
        className="text-xs"
      >
        <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        <span>Muat ulang karyawan</span>
      </Button>
    );
  }

  if (!activeEmployee) {
    return (
      <div className="inline-flex items-center min-h-11 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs text-[#6E6E73]">
        Belum ada karyawan
      </div>
    );
  }

  return (
    <div className="w-full sm:w-auto">
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          aria-label={`Ganti karyawan aktif: ${activeEmployee.name} (${activeEmployee.employeeCode})`}
          className={cn(
            'flex items-center justify-between gap-2.5 min-h-11 w-full sm:w-auto sm:min-w-[15rem] max-w-full rounded-xl border border-[#86868B] bg-[#FFFFFF] px-3 py-1.5 text-left select-none touch-manipulation transition-[background-color,border-color,box-shadow,transform] duration-100 ease-out',
            'hover:bg-[#F5F5F7] active:bg-[#EBEBF0] active:scale-[0.97]',
            open && 'border-[#1664FE] ring-2 ring-[#1664FE]/20'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#1D1D1F] border border-[#E5E5EA]"
              aria-hidden="true"
            >
              {activeEmployee.role === 'ADMIN' ? (
                <ShieldCheck className="h-4 w-4 text-[#1664FE]" strokeWidth={1.75} />
              ) : (
                <User className="h-4 w-4 text-[#6E6E73]" strokeWidth={1.75} />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium text-[#1D1D1F]">
                  {activeEmployee.name}
                </span>
                {activeEmployee.role === 'ADMIN' ? (
                  <Badge variant="accent" className="px-1.5 py-0 text-[0.6875rem]">
                    HR Admin
                  </Badge>
                ) : null}
              </div>
              <p className="truncate text-xs text-[#6E6E73] tabular-nums">
                {activeEmployee.employeeCode} - {activeEmployee.departmentName}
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
            <DropdownMenuLabel>Pilih Akun Demo</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={activeEmployee.id}
              onValueChange={(value) => {
                if (typeof value === 'string' && value) {
                  setActiveEmployeeId(value);
                }
              }}
            >
              {employees.map((employee) => (
                <DropdownMenuRadioItem key={employee.id} value={employee.id}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium text-[#1D1D1F] truncate">
                      {employee.name}
                    </span>
                    {employee.role === 'ADMIN' ? (
                      <Badge variant="accent" className="px-1.5 py-0 text-[0.6875rem]">
                        HR Admin
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#6E6E73] truncate tabular-nums">
                    {employee.employeeCode} - {employee.departmentName}
                  </p>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

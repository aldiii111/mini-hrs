'use client';

import type { LeaveBalanceDTO } from '../type';

interface LeaveBalanceGridProps {
  balance: LeaveBalanceDTO;
  columns?: 'rail' | 'wide';
}

export function LeaveBalanceGrid({
  balance,
  columns = 'rail',
}: LeaveBalanceGridProps) {
  const gridClass =
    columns === 'wide'
      ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid grid-cols-1 gap-3 sm:grid-cols-2';

  return (
    <div className={gridClass}>
      <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
        <p className="text-xs font-medium text-[#6E6E73]">Kuota Tahunan</p>
        <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#1D1D1F] tabular-nums">
          {balance.quota}{' '}
          <span className="text-sm font-normal text-[#6E6E73]">hari</span>
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
        <p className="text-xs font-medium text-[#6E6E73]">Terpakai</p>
        <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#1D1D1F] tabular-nums">
          {balance.used}{' '}
          <span className="text-sm font-normal text-[#6E6E73]">hari</span>
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
        <p className="text-xs font-medium text-[#6E6E73]">Sedang Diajukan</p>
        <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#9A5B00] tabular-nums">
          {balance.pending}{' '}
          <span className="text-sm font-normal text-[#6E6E73]">hari</span>
        </p>
      </div>

      <div className="rounded-xl border border-[#C7DBFF] bg-[#EEF4FF] p-4">
        <p className="text-xs font-medium text-[#0C47BD]">Sisa Tersedia</p>
        <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] leading-tight text-[#0F56E5] tabular-nums">
          {balance.available}{' '}
          <span className="text-sm font-normal text-[#1D1D1F]">hari</span>
        </p>
      </div>
    </div>
  );
}

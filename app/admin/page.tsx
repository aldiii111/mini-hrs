import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { AdminView } from '@/features/admin';

function AdminPageFallback() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Memuat halaman admin">
      <span className="sr-only">Memuat halaman admin...</span>
      <Skeleton className="h-14 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto w-full max-w-[1120px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.15] text-[#1D1D1F]">
          Panel Admin HR
        </h1>
        <p className="text-sm text-[#6E6E73]">
          Kelola persetujuan pengajuan cuti karyawan dan pantau rekap kehadiran bulanan.
        </p>
      </div>

      <Suspense fallback={<AdminPageFallback />}>
        <AdminView />
      </Suspense>
    </div>
  );
}

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui';
import { useAuth } from '@/components/user-context';
import { AdminDashboard } from './AdminDashboard';

export function AdminView() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const isUnauthorized = !isLoading && (!user || user.role !== 'ADMIN');

  useEffect(() => {
    if (isUnauthorized) {
      router.replace('/?notice=admin_only');
    }
  }, [isUnauthorized, router]);

  if (isLoading || !user || user.role !== 'ADMIN') {
    const statusLabel = isUnauthorized
      ? 'Mengalihkan ke halaman utama...'
      : 'Memuat panel admin...';

    return (
      <div
        className="space-y-6"
        role="status"
        aria-busy="true"
        aria-label={statusLabel}
      >
        <span className="sr-only">{statusLabel}</span>
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <AdminDashboard reviewerName={`${user.name} (${user.employeeCode})`} />
  );
}

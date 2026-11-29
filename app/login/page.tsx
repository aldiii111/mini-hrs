import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card, Skeleton } from '@/components/ui';
import { LoginForm } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Masuk | DigiDreams Mini-HRIS',
  description: 'Masuk ke portal absensi dan cuti karyawan DigiDreams.',
};

function AuthFormFallback() {
  return (
    <Card
      className="mx-auto w-full max-w-[440px]"
      role="status"
      aria-busy="true"
      aria-label="Memuat formulir masuk"
    >
      <span className="sr-only">Memuat formulir masuk...</span>
      <div className="space-y-4">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<AuthFormFallback />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

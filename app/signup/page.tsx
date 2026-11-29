import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card, Skeleton } from '@/components/ui';
import { SignupForm } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Daftar Akun | DigiDreams Mini-HRIS',
  description: 'Buat akun karyawan baru di portal DigiDreams Mini-HRIS.',
};

function SignupFormFallback() {
  return (
    <Card
      className="mx-auto w-full max-w-[440px]"
      role="status"
      aria-busy="true"
      aria-label="Memuat formulir pendaftaran"
    >
      <span className="sr-only">Memuat formulir pendaftaran...</span>
      <div className="space-y-4">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </Card>
  );
}

export default function SignupPage() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<SignupFormFallback />}>
        <SignupForm />
      </Suspense>
    </div>
  );
}

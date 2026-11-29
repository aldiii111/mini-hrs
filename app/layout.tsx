import { Suspense } from 'react';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { UserProvider } from '@/components/user-context';
import { ToastProvider } from '@/components/toast-provider';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

const plusJakartaSans = localFont({
  src: './fonts/plus-jakarta-sans.woff2',
  variable: '--font-plus-jakarta-sans',
  weight: '200 800',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DigiDreams Mini-HRIS',
  description: 'Portal absensi harian, pengajuan cuti, dan rekap kehadiran DigiDreams.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#F5F5F7] text-[#1D1D1F]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:bg-[#1664FE] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Lewati ke konten utama
        </a>
        <Suspense fallback={<div className="min-h-dvh bg-[#F5F5F7]" aria-hidden="true" />}>
          <UserProvider>
            <ToastProvider>
              <div className="min-h-dvh flex flex-col">
                <Header />
                <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
                  <Suspense fallback={null}>{children}</Suspense>
                </main>
                <Footer />
              </div>
            </ToastProvider>
          </UserProvider>
        </Suspense>
      </body>
    </html>
  );
}

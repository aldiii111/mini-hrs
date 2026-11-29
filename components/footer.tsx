'use client';

import Image from 'next/image';

export function Footer() {
  return (
    <footer className="border-t border-[#E5E5EA] bg-[#FFFFFF]">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Image
            src="/brand/digidreams-logo.png"
            alt="Digi Dreams Cafe & Space"
            width={118}
            height={33}
            className="h-7 w-auto"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6E6E73]">
          <span>Portal HRIS Internal (Zona Waktu Asia/Jakarta WIB)</span>
          <a
            href="https://digidreams.id"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg px-1.5 font-medium text-[#0C47BD] touch-manipulation transition-[color,transform] duration-100 ease-out hover:text-[#1664FE] hover:underline active:scale-[0.97]"
          >
            digidreams.id
          </a>
        </div>
      </div>
    </footer>
  );
}

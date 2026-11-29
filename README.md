# DigiDreams Mini-HRIS

Aplikasi Mini-HRIS berbasis Next.js 16, TypeScript, Tailwind CSS 4, Prisma ORM, dan PostgreSQL untuk pengelolaan absensi harian (Clock In / Clock Out), pengajuan cuti karyawan, persetujuan Admin HR, serta rekap kehadiran bulanan.

## Prasyarat

- Node.js 20+
- pnpm 12+ (`corepack enable` atau `npm i -g pnpm`)
- Docker & Docker Compose

## Instalasi & Menjalankan Secara Lokal

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Siapkan environment variables:**
   Salin `.env.example` menjadi `.env` (jika belum ada):
   ```bash
   cp .env.example .env
   ```
   Isi `.env`:
   ```env
   DATABASE_URL="postgresql://hris_user:hris_pass@localhost:5432/mini_hris?schema=public"
   ```

3. **Jalankan PostgreSQL via Docker Compose:**
   ```bash
   docker compose up -d
   docker compose ps
   ```
   Pastikan status container `mini-hris-postgres` sudah `healthy`.

4. **Jalankan migrasi Prisma dan seed database:**
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```
   Script tambahan yang tersedia di `package.json`:
   - `pnpm db:push` - Push schema Prisma tanpa migrasi
   - `pnpm db:seed` - Menjalankan ulang seed secara idempoten
   - `pnpm db:studio` - Membuka Prisma Studio untuk inspeksi data

5. **Jalankan server development:**
   ```bash
   pnpm dev
   # atau
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

## Alur Demo Singkat

1. **Dasbor Karyawan (`/`)**:
   - Gunakan **User Switcher** di header untuk memilih karyawan (misalnya `EMP-001 - Budi Santoso` atau `EMP-002 - Siti Rahayu`).
   - Lihat jam real-time WIB, riwayat absensi 5 hari kerja terakhir yang sudah ter-seed, dan tombol **Clock In / Clock Out**.
   - Buka bagian **Cuti**, periksa ringkasan saldo (`Kuota`, `Terpakai`, `Menunggu`, `Tersedia`), lalu klik **Ajukan Cuti** untuk membuat pengajuan baru.
2. **Panel Admin HR (`/admin`)**:
   - Beralih ke akun Admin HR (`EMP-006 - Rina Kusuma`, departemen `Human Resources`) melalui User Switcher atau tombol alih cepat pada halaman `/admin`.
   - Di tab **Pengajuan Cuti**, setujui (`Setujui`) atau tolak (`Tolak`) pengajuan `PENDING` (termasuk data awal `LV-2026-001`).
   - Di tab **Rekap Bulanan**, filter berdasarkan bulan (`YYYY-MM`) dan departemen untuk melihat ringkasan `Hari Kerja`, `Hadir`, `Terlambat`, `Total Telat`, `Cuti`, dan `Tanpa Keterangan`.

## Asumsi & Aturan Bisnis

- **Timezone:** Seluruh perhitungan tanggal, jam kerja, batas telat, dan riwayat absensi menggunakan zona waktu **`Asia/Jakarta` (WIB)**.
- **Autentikasi & User Switcher:** Aplikasi tidak menggunakan login/password; pergantian konteks karyawan atau Admin HR dilakukan melalui **User Switcher** di header (`EMP-001` s.d. `EMP-005` sebagai `EMPLOYEE`, `EMP-006` sebagai `ADMIN`).
- **Hari Kerja:** Hari kerja standar adalah **Senin s.d. Jumat** (Sabtu dan Minggu dianggap akhir pekan; hari libur nasional belum dimodelkan secara default di tabel database).
- **Aturan Clock In / Clock Out:**
  - Jam mulai kerja adalah `08:00:00` WIB.
  - Status `ON_TIME` diberikan jika Clock In dilakukan **sebelum `08:16:00` WIB** (`< 08:16:00`, `lateMinutes: 0`).
  - Status `LATE` diberikan jika Clock In dilakukan pada **`08:16:00` WIB atau lebih** (`>= 08:16:00`), dengan `lateMinutes` dihitung dari `08:00:00` WIB.
  - Clock In ditolak pada hari **Sabtu dan Minggu** (termasuk jika dites langsung pada hari Minggu tanggal saat ini `2026-11-29`), serta ditolak jika sudah Clock In di hari yang sama atau sedang berada pada masa cuti `APPROVED`.
- **Rumus Saldo Cuti Tahunan:**
  - `remaining = quota - used` (`used` = total `workingDays` dari pengajuan `APPROVED` pada tahun berjalan yang memotong saldo).
  - `available = quota - used - pending` (`pending` = total `workingDays` dari pengajuan `PENDING` pada tahun berjalan yang memotong saldo).
  - `Cuti Sakit (SICK)` memiliki `deductsBalance = false` sehingga tidak memotong saldo cuti tahunan.

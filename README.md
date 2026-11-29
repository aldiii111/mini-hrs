# DigiDreams Mini-HRIS

Aplikasi Mini-HRIS berbasis Next.js 16, TypeScript, Tailwind CSS 4, Prisma ORM, dan PostgreSQL untuk pengelolaan absensi harian (Clock In / Clock Out), pengajuan cuti karyawan, persetujuan Admin HR, serta rekap kehadiran bulanan dengan autentikasi sesi cookie `httpOnly` dan kontrol akses berbasis peran (`EMPLOYEE` dan `ADMIN`).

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
   AUTH_SECRET="dev-only-mini-hris-secret-change-in-production-32chars"
   ```
   > **Catatan Keamanan (dev-only):** Nilai `AUTH_SECRET` di atas hanya untuk pengembangan lokal. Wajib diganti dengan secret acak minimal 32 karakter sebelum deployment production.

3. **Jalankan PostgreSQL via Docker Compose:**
   ```bash
   docker compose up -d
   docker compose ps
   ```
   Pastikan status container `mini-hris-postgres` sudah `healthy`.

4. **Jalankan migrasi Prisma dan seed database:**
   ```bash
   pnpm db:setup
   # sama dengan: npx prisma migrate dev && npx prisma db seed
   ```
   Langkah ini wajib diulang setiap kali ada migrasi baru (misalnya
   `add_password_hash`). Tanpa seed ulang, akun demo EMP-001..EMP-006
   punya `passwordHash` kosong dan login akan gagal dengan 503
   `PASSWORD_NOT_SET`, bukan karena password demo salah.
   Setelah migrasi, restart `pnpm dev` supaya Prisma Client yang
   di-cache worker dev ikut ter-update.
   Script tambahan yang tersedia di `package.json`:
   - `pnpm db:setup` - Migrate + seed dalam satu perintah
   - `pnpm db:migrate` - `prisma migrate dev`
   - `pnpm db:push` - Push schema Prisma tanpa migrasi
   - `pnpm db:seed` - Menjalankan ulang seed secara idempoten
   - `pnpm db:studio` - Membuka Prisma Studio untuk inspeksi data

## Troubleshooting Login / Signup

- **Login akun demo selalu "Email atau password salah" (401)** — cek
  dulu apakah itu 503 `PASSWORD_NOT_SET`: jalankan
  `pnpm db:setup`, lalu restart `pnpm dev`. Password demo hanya
  terisi setelah seed berjalan setelah migrasi `add_password_hash`.
- **Login / signup 503 `DB_NOT_MIGRATED`** — kolom `passwordHash`
  belum ada di database. Jalankan `pnpm db:setup`, lalu restart
  `pnpm dev`.
- **Signup: tombol Daftar tidak bisa diklik / "Gagal memuat departemen"**
  — tombol sengaja di-disable kalau daftar departemen kosong. Cek
  `docker compose ps` (harus `healthy`), lalu `pnpm db:setup`.
- **Habis login langsung balik ke `/login`** — cookie sesi
  (`mini_hris_session`) tidak terverifikasi. Di production pastikan
  `AUTH_SECRET` terisi di `.env`; di dev, restart `pnpm dev`.

5. **Jalankan server development:**
   ```bash
   pnpm dev
   # atau
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser (pengguna yang belum login akan diarahkan ke `/login`).

## Kredensial Demo (dev-only)

> **Peringatan (dev-only):** Akun dan password di bawah ini di-seed khusus untuk pengujian lokal (`development`). Segera ubah seluruh password dan `AUTH_SECRET` sebelum aplikasi dijalankan di lingkungan production.

| Kode | Nama | Email | Peran | Password (dev-only) |
|---|---|---|---|---|
| `EMP-006` | Rina Kusuma | `rina.kusuma@digidreams.id` | `ADMIN` (HR Admin) | `AdminHR#2026` |
| `EMP-001` | Budi Santoso | `budi.santoso@digidreams.id` | `EMPLOYEE` | `Karyawan#2026` |
| `EMP-002` | Siti Rahayu | `siti.rahayu@digidreams.id` | `EMPLOYEE` | `Karyawan#2026` |
| `EMP-003` | Andi Wijaya | `andi.wijaya@digidreams.id` | `EMPLOYEE` | `Karyawan#2026` |
| `EMP-004` | Dewi Lestari | `dewi.lestari@digidreams.id` | `EMPLOYEE` | `Karyawan#2026` |
| `EMP-005` | Fajar Pratama | `fajar.pratama@digidreams.id` | `EMPLOYEE` | `Karyawan#2026` |

## Alur Demo Singkat

1. **Login / Pendaftaran (`/login`, `/signup`)**:
   - Masuk menggunakan salah satu akun **dev-only** di atas, atau daftar karyawan baru melalui `/signup` (akun baru otomatis mendapat peran `EMPLOYEE` dan kode karyawan sekuensial `EMP-007` dst.).
2. **Dasbor Karyawan (`/`)**:
   - Lihat jam real-time WIB, riwayat absensi 5 hari kerja terakhir yang sudah ter-seed, dan tombol **Clock In / Clock Out**.
   - Buka bagian **Cuti**, periksa ringkasan saldo (`Kuota Tahunan`, `Terpakai`, `Sedang Diajukan`, `Sisa Tersedia`), lalu klik **Ajukan Cuti** untuk membuat pengajuan baru.
3. **Panel Admin HR (`/admin`)**:
   - Masuk sebagai Admin HR (`EMP-006` - `rina.kusuma@digidreams.id`), lalu buka `/admin`. Akun `EMPLOYEE` yang mengakses `/admin` akan dialihkan kembali ke `/`.
   - Di tab **Pengajuan Cuti**, setujui (`Setujui`) atau tolak (`Tolak`) pengajuan `PENDING` (termasuk data awal `LV-2026-001`).
   - Di tab **Rekap Bulanan**, filter berdasarkan bulan (`YYYY-MM`) dan departemen untuk melihat ringkasan `Hari Kerja`, `Hadir`, `Terlambat`, `Total Telat`, `Cuti`, dan `Tanpa Keterangan`, atau klik **Ekspor CSV**.

## Asumsi & Aturan Bisnis

- **Timezone:** Seluruh perhitungan tanggal, jam kerja, batas telat, dan riwayat absensi menggunakan zona waktu **`Asia/Jakarta` (WIB)**.
- **Autentikasi & RBAC:** Sesi menggunakan cookie `httpOnly` (`mini_hris_session`) yang ditandatangani dengan HMAC-SHA256 (`AUTH_SECRET`) dan password di-hash dengan `bcryptjs`. Seluruh endpoint bisnis memvalidasi sesi dan kepemilikan data di server (`EMPLOYEE` hanya dapat mengakses data miliknya sendiri; `ADMIN` dapat mengakses panel HR, persetujuan cuti, dan rekap bulanan).
- **Hari Kerja & Libur Nasional:** Hari kerja standar adalah **Senin s.d. Jumat** dikurangi tanggal pada tabel `Holiday` (seed menyertakan `2026-12-25` - `Hari Raya Natal`).
- **Aturan Clock In / Clock Out:**
  - Jam mulai kerja adalah `08:00:00` WIB.
  - Status `ON_TIME` diberikan jika Clock In dilakukan **sebelum `08:16:00` WIB** (`< 08:16:00`, `lateMinutes: 0`).
  - Status `LATE` diberikan jika Clock In dilakukan pada **`08:16:00` WIB atau lebih** (`>= 08:16:00`), dengan `lateMinutes` dihitung dari `08:00:00` WIB.
  - Clock In ditolak pada hari **Sabtu dan Minggu**, serta ditolak jika sudah Clock In di hari yang sama atau sedang berada pada masa cuti `APPROVED`.
- **Rumus Saldo Cuti Tahunan:**
  - `remaining = quota - used` (`used` = total `workingDays` dari pengajuan `APPROVED` pada tahun berjalan yang memotong saldo).
  - `available = quota - used - pending` (`pending` = total `workingDays` dari pengajuan `PENDING` pada tahun berjalan yang memotong saldo).
  - `Cuti Sakit (SICK)` memiliki `deductsBalance = false` sehingga tidak memotong saldo cuti tahunan.

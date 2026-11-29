# Project Hand‑off Documentation

## Ringkasan Pekerjaan

- **Tujuan**: Refaktor Mini‑HRIS menjadi dua hub dashboard (`/` untuk karyawan, `/admin` untuk admin), menambahkan autentikasi login/signup berbasis bcrypt & cookie httpOnly, memperbaiki layout desktop menjadi **compact** (maks‑lebar 1120 px), serta memastikan UI mengikuti **Apple Design** dan **anti‑slop**.
- **Paket yang dipakai**: Next.js 16, shadcn/ui, TailwindCSS, Prisma, Vitest, bcryptjs.

## Langkah‑langkah Utama (urutan kerja swarm)

| Sub‑agent | Tugas | File yang dimodifikasi |
|-----------|-------|------------------------|
| `planner‑v2` | Buat `PLAN-REFACTOR.md` – rencana auth, peta rute, token layout, tabel kepemilikan file. | `PLAN-REFACTOR.md` |
| `setup‑auth` | Tambah `passwordHash` di `prisma/schema.prisma`, migrasi `add_password_hash`, seed dev, buat API auth (`signup`, `login`, `logout`, `me`), util `lib/auth.ts`, session middleware. | `prisma/schema.prisma`, `prisma/migrations/...add_password_hash`, `prisma/seed.ts`, `app/api/auth/signup/route.ts`, `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`, `app/api/auth/me/route.ts`, `lib/auth.ts` |
| `layout‑shell` | Redesign shell: container maksimal 1120 px, ubah `header` (hapus `UserSwitcher`, tambahkan `UserMenu`), buat `footer`, sesuaikan `app/layout.tsx`. | `app/layout.tsx`, `components/header.tsx`, `components/footer.tsx`, `components/user-menu.tsx` |
| `employee‑dashboard` | Implementasi hub karyawan: jam WIB real‑time, Clock‑In/Out, status hari ini, kartu saldo cuti, formulir cuti, tabel kehadiran 14 hari, daftar cuti saya. | `app/page.tsx`, `features/attendance/...`, `features/leave/...` |
| `admin‑dashboard` | Implementasi hub admin: tab Pengajuan Cuti (filter + modal), tab Rekap Bulanan (picker, filter, tabel). | `app/admin/page.tsx`, `features/admin/...` |
| `ui‑polish` | Poles UI menggunakan **skill apple‑design**: spacing 8 pt, accent `#1664FE`, warna netral, target sentuh `min‑h‑11`, satu `h1` per halaman, heading hierarchy, remove placeholder lorem ipsum, dll. | Semua komponen UI, `app/globals.css`, `components/ui/*` |
| `antislop‑v2` | Validasi UI dengan skill **/antislop‑ui**; perbaikan 4 isu, audit akhir `anti‑slop/audit-002-2026-11-29.md`. | N/A (perbaikan di UI) |
| `verifier‑v2` | Verifikasi akhir: pastikan file domain tidak berubah, migrasi DB up‑to‑date, semua 23 **Vitest** lulus, build Next.js berhasil, demo end‑to‑end (signup → login → clock‑in → leave → admin approve). | N/A |

## Struktur Direktori Fitur (One‑Feature‑Per‑Folder)

```
features/
│   attendance/
│   ├─ components/   # kartu, tabel
│   ├─ hooks/        # useAttendance
│   ├─ lib/          # helper API
│   ├─ action/       # server actions
│   └─ type.tsx      # tipe data khusus
│   leave/
│   ├─ ...
│   admin/
│   ├─ components/
│   ├─ hooks/
│   ├─ lib/
│   └─ type.tsx
```

Setiap fitur memiliki subfolder **components**, **hooks**, **lib**, **action**, dan file **type.tsx** untuk tipe‑tipe khusus.

## Auth Detail

- **Model**: `Employee` di Prisma menambah `passwordHash String @default("")`.
- **Migration**: `prisma/migrations/<timestamp>_add_password_hash/`.
- **Signup**: menerima `name, email, department, password, confirmPassword`; menghasilkan `employeeCode` otomatis (`EMP-007` selanjutnya).
- **Login**: memverifikasi email + bcrypt, mengatur cookie httpOnly `session-token`.
- **Logout**: menghapus cookie.
- **Guard**: Middleware `lib/auth.ts` pada semua API (`attendance/*`, `leave/*`, `admin/recap/*`) memeriksa sesi; karyawan hanya dapat mengakses data miliknya, admin dapat mengakses semua; `reviewedById` di‐set dari `session.userId`.

## Layout Tokens (global CSS)

```css
/* globals */
.container {
  @apply mx-auto w-full max-w-[1120px] px-4 sm:px-6 py-6 sm:py-8;
}
```

Semua halaman dibungkus dengan kelas `container`.

## Testing & Build

```bash
# Pastikan DB berjalan
docker compose up -d
# Prisma migrate
npx prisma migrate deploy
# Run tests
npm test   # 23/23 passed
# Build
npm run build
```

## Catatan Pengembangan

- **Tidak** mengubah file `lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, `lib/recap.ts`.
- Next.js 16 `cacheComponents:true` dipertahankan; tidak ada `force-dynamic`.
- Semua komponen UI memakai **shadcn** bila memungkinkan.
- Audit anti‑slop tercatat di `anti-slop/audit-002-2026-11-29.md`.

## Cara Deploy

1. Set variabel env `DATABASE_URL` dan `AUTH_SECRET` di produksi.
2. Jalankan migrasi: `npx prisma migrate deploy`.
3. Build dan jalankan Next.js di mode produksi.

---

*Dokumen ini dibuat sebagai hand‑off agar agen berikutnya dapat melanjutkan tanpa harus membaca seluruh riwayat percakapan.*
# DigiDreams Mini-HRIS - Refactoring Plan (Real Auth + Compact Layout)

**Project Path:** `/home/aldi/workspace/apps/mini-hrs`  
**Baseline Stack:** Next.js `16.4.6` (`cacheComponents: true`, `partialPrefetching: true`), React `19.3.0`, Tailwind CSS `4.3.3`, TypeScript `5` (`strict: true`), PostgreSQL + Prisma `6.19.3`, Vitest `5.1.2`.

Dokumen ini menjadi kontrak tunggal untuk refactoring dari mode demo User Switcher ke autentikasi nyata berbasis sesi cookie (`httpOnly`) serta perapian tata letak desktop-compact (`1120px`). Seluruh worker wajib mematuhi kepemilikan file, tanda tangan kontrak, dan aturan preservasi di bawah ini.

---

## 1. Auth Plan

### 1.1 Skema Prisma & Migrasi
- **Perubahan `prisma/schema.prisma`:**
  - Tambahkan field berikut pada model `Employee` (pertahankan seluruh kolom dan relasi existing):
    ```prisma
    passwordHash String @default("")
    ```
- **Migrasi:**
  - Buat migrasi baru bernama `add_password_hash`:
    ```bash
    npx prisma migrate dev --name add_password_hash
    ```
  - **DILARANG** mengubah atau menghapus file migrasi existing di `prisma/migrations/20261129072227_init/` dan `prisma/migrations/20261129073506_add_holidays/`.

### 1.2 Dependencies & Environment Variables
- **Dependencies (`package.json`):**
  - Tambahkan runtime dependency: `bcryptjs`
  - Tambahkan dev dependency: `@types/bcryptjs`
- **Environment (`.env.example` dan `.env`):**
  - Tambahkan `AUTH_SECRET` untuk penandatanganan token sesi HMAC-SHA256:
    ```env
    DATABASE_URL="postgresql://hris_user:hris_pass@localhost:5432/mini_hris?schema=public"
    AUTH_SECRET="dev-only-mini-hris-secret-change-in-production-32chars"
    ```

### 1.3 Seed Dev-Only (`prisma/seed.ts`) & Dokumentasi (`README.md`)
- Gunakan `bcryptjs` (`bcrypt.hash(password, 10)`) untuk mengisi `passwordHash` secara idempoten (pada `create` dan `update`) khusus untuk environment development:
  - `EMP-006` (`rina.kusuma@digidreams.id`, role `ADMIN`): password dev `AdminHR#2026`
  - `EMP-001`..`EMP-005` (role `EMPLOYEE`): password dev `Karyawan#2026`
- Tetap pertahankan seluruh seed existing (4 departemen, 2 leave type `ANNUAL`/`SICK`, 6 karyawan `EMP-001`..`EMP-006`, 5 hari absensi terakhir `EMP-001` & `EMP-002`, 1 pengajuan `LV-2026-001`, dan libur `2026-12-25`).
- Dokumentasikan kredensial demo tersebut di `README.md` dengan label eksplisit **dev-only** (peringatan agar mengganti password dan `AUTH_SECRET` sebelum production).

### 1.4 Token & Session Utilities
#### `lib/session-token.ts` (Edge & Node Compatible, Zero Prisma)
- **Aturan impor:** DILARANG mengimpor `@prisma/client`, `lib/prisma.ts`, `bcryptjs`, atau modul filesystem Node (`fs`), agar aman dijalankan langsung oleh `proxy.ts`.
- Gunakan Web Crypto API (`globalThis.crypto.subtle`) untuk HMAC-SHA256 + base64url encoding + constant-time signature verification.
- **Konstanta & Tipe:**
  ```ts
  export const SESSION_COOKIE_NAME = 'mini_hris_session' as const;
  export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

  export interface SessionTokenPayload {
    sub: string; // employee.id
    employeeCode: string;
    role: 'EMPLOYEE' | 'ADMIN';
    name: string;
    iat: number; // unix seconds
    exp: number; // unix seconds
  }

  export function signSessionToken(
    payload: Omit<SessionTokenPayload, 'iat' | 'exp'>,
    ttlSeconds?: number
  ): Promise<string>;

  export function verifySessionToken(
    token: string
  ): Promise<SessionTokenPayload | null>;
  ```
- **Secret handling:** Baca `process.env.AUTH_SECRET` di dalam fungsi runtime (bukan top-level throw agar `next build` aman). Pada `NODE_ENV !== 'production'`, sediakan fallback dev secret deterministik jika `AUTH_SECRET` kosong; pada `NODE_ENV === 'production'`, tolak verifikasi (`null`) dan gagalkan penandatanganan jika `AUTH_SECRET` tidak disetel.

#### `lib/auth.ts` (Node Server Helpers)
- Password helpers memakai `bcryptjs` (`SALT_ROUNDS = 10`):
  ```ts
  export function hashPassword(plain: string): Promise<string>;
  export function verifyPassword(plain: string, hash: string): Promise<boolean>;
  ```
- Cookie helpers:
  - Nama cookie: `SESSION_COOKIE_NAME` (`mini_hris_session`)
  - Opsi cookie: `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `secure: process.env.NODE_ENV === 'production'`, `maxAge: SESSION_TTL_SECONDS`.
  ```ts
  export function setSessionCookie(response: NextResponse, token: string): void;
  export function clearSessionCookie(response: NextResponse): void;
  ```
- Session resolver & guard helpers:
  ```ts
  export interface AuthUserDTO {
    id: string;
    employeeCode: string;
    name: string;
    email: string;
    departmentId: string;
    departmentName: string;
    role: 'EMPLOYEE' | 'ADMIN';
    annualLeaveQuota: number;
    joinDate: string; // YYYY-MM-DD
  }

  export type AuthGuardResult =
    | { ok: true; user: AuthUserDTO }
    | { ok: false; response: NextResponse };

  export function getSessionUser(): Promise<AuthUserDTO | null>;
  export function requireAuth(): Promise<AuthGuardResult>;
  export function requireAdmin(): Promise<AuthGuardResult>;
  ```
- **Perilaku `getSessionUser()`:**
  1. Baca cookie `mini_hris_session` via `await cookies()` (`next/headers`).
  2. Verifikasi token melalui `verifySessionToken(token)`.
  3. Query `prisma.employee.findUnique({ where: { id: payload.sub }, include: { department: true } })`.
  4. Kembalikan `AuthUserDTO` tanpa `passwordHash` (atau `null` bila token invalid/kedaluwarsa/user tidak ditemukan).
- **Perilaku `requireAuth()` & `requireAdmin()`:**
  - `requireAuth()`: jika `!user` -> `{ ok: false, response: NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 }) }`.
  - `requireAdmin()`: panggil `requireAuth()`; jika `user.role !== 'ADMIN'` -> `{ ok: false, response: NextResponse.json({ error: 'Akses ditolak: hanya Admin HR yang diizinkan.' }, { status: 403 }) }`.

### 1.5 Auth Endpoints (`app/api/auth/*`)
Semua endpoint menggunakan JSON `{ error: string }` untuk error.

1. **`POST /api/auth/signup`**
   - **Body:** `{ name: string, email: string, departmentId: string, password: string, confirmPassword: string }`
   - **Validasi:**
     - `name.trim().length < 2` -> `400` `{ error: 'Nama lengkap minimal 2 karakter.' }`
     - Email harus valid (`/^\S+@\S+\.\S+$/`), dinormalisasi `email.trim().toLowerCase()` -> `400` `{ error: 'Format email tidak valid.' }`
     - `password.length < 8` -> `400` `{ error: 'Password minimal 8 karakter.' }`
     - `password !== confirmPassword` -> `400` `{ error: 'Konfirmasi password tidak cocok.' }`
     - `departmentId` kosong atau tidak ditemukan di DB -> `400` `{ error: 'Departemen tidak valid.' }`
     - Email sudah ada (cek unik + tangkap Prisma `P2002`) -> `409` `{ error: 'Email sudah terdaftar.' }`
   - **Aturan Wajib:**
     - `role` **SELALU** `Role.EMPLOYEE` (abaikan nilai `role` apa pun dari body request).
     - `employeeCode` di-generate otomatis secara sekuensial di dalam `prisma.$transaction`: cari seluruh `employeeCode` dengan prefix `EMP-`, ambil angka terbesar `maxSeq`, lalu gunakan `EMP-${String(Math.max(maxSeq, 6) + 1).padStart(3, '0')}` (`EMP-007` dst.).
     - `annualLeaveQuota = 12`, `joinDate = parseDateOnlyToUtc(getTodayWibString())`.
     - Sign token, set cookie `mini_hris_session`, kembalikan `201 Created` `{ user: AuthUserDTO }`.

2. **`POST /api/auth/login`**
   - **Body:** `{ email: string, password: string }`
   - Normalisasi `email.trim().toLowerCase()`. Validasi non-empty -> `400` `{ error: 'Email dan password wajib diisi.' }`.
   - Cari `Employee` berdasarkan `email`, pastikan `passwordHash` terisi, lalu cek `await verifyPassword(password, employee.passwordHash)`.
   - Jika user tidak ditemukan atau password salah -> `401 Unauthorized` `{ error: 'Email atau password salah.' }` (pesan seragam, cegah enumerasi akun).
   - Jika cocok: sign token, set cookie `mini_hris_session`, kembalikan `200 OK` `{ user: AuthUserDTO }`.

3. **`POST /api/auth/logout`**
   - Hapus cookie `mini_hris_session` (`clearSessionCookie`), kembalikan `200 OK` `{ ok: true }`.

4. **`GET /api/auth/me`**
   - Wajib panggil `await connection()`.
   - Panggil `await getSessionUser()`.
   - Jika `null` -> `401 Unauthorized` `{ error: 'Sesi tidak valid atau belum login.' }`.
   - Jika ada -> `200 OK` `{ user: AuthUserDTO }`.

### 1.6 Route Guards (`proxy.ts` - Next.js 16)
Mengikuti spesifikasi resmi Next.js 16 (`node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`):
- Lokasi file: `/home/aldi/workspace/apps/mini-hrs/proxy.ts`
- Export: `export async function proxy(request: NextRequest)` dan `export const config = { matcher: [...] }`
- **Matcher:** Jalankan pada rute halaman dan API non-statis (kecualikan `/_next/static`, `/_next/image`, `/favicon.ico`, `/icon.png`, `/brand/`, serta ekstensi aset statis `.png`, `.svg`, `.woff2`, dll.).
- **Aturan Routing:**
  - `/api/auth/*` dan `GET /api/departments` (dibutuhkan form `/signup`): loloskan langsung ke route handler.
  - `/api/*` lainnya: jika tidak ada token atau `verifySessionToken` menghasilkan `null`, langsung kembalikan `401` JSON `{ error: 'Silakan login terlebih dahulu.' }` (atau loloskan ke route handler untuk cek DB `requireAuth`/`requireAdmin`, dan pastikan halaman API tidak pernah di-redirect HTML ke `/login`).
  - Rute halaman publik (`/login`, `/signup`):
    - Jika token valid (`session !== null`) -> redirect ke `/`.
    - Jika `!session` -> izinkan render.
  - Rute halaman terproteksi (`/`, `/admin`, atau path halaman lain):
    - Jika `!session` -> redirect ke `/login`.
    - Jika `pathname.startsWith('/admin')` dan `session.role !== 'ADMIN'` -> redirect ke `/?notice=admin_only`.
    - Jika `session.role === 'ADMIN'` -> diizinkan mengakses `/` dan `/admin`.
- **Notice Handler di `/`:** Halaman `/` membaca query param `notice=admin_only` (di dalam `<Suspense>`), menampilkan toast info/error (`"Halaman Admin HR hanya dapat diakses oleh akun Admin HR."`), lalu membersihkan query param via `router.replace('/')`.

### 1.7 Proteksi Seluruh API Bisnis (`app/api/*` & `features/admin/action/leave-review.ts`)
Semua endpoint bisnis berikut WAJIB memeriksa sesi di server (jangan percaya body/query dari klien):

| Endpoint | Guard Sesi & Peran | Aturan Kepemilikan Data (`employeeId` / `reviewedById`) |
|---|---|---|
| `GET /api/departments` | Publik (untuk dropdown `/signup` & filter `/admin`) | Hanya mengembalikan `{ id, name }` |
| `GET /api/leave-types` | `requireAuth()` | Semua user login |
| `GET /api/holidays` | `requireAuth()` | Semua user login |
| `GET /api/employees` | `requireAuth()` | `EMPLOYEE` hanya menerima `[user]` (403 jika filter tidak cocok/minta semua); `ADMIN` bisa akses daftar (tanpa `passwordHash`) |
| `GET /api/attendance` | `requireAuth()` | Jika `employeeId` kosong pakai `user.id`; `EMPLOYEE` -> `403` jika `employeeId !== user.id`; `ADMIN` boleh akses semua |
| `POST /api/attendance/clock-in` | `requireAuth()` | `targetEmployeeId = body.employeeId \|\| user.id`; `EMPLOYEE` -> `403` jika `targetEmployeeId !== user.id`; `ADMIN` boleh akses semua |
| `POST /api/attendance/clock-out` | `requireAuth()` | `targetEmployeeId = body.employeeId \|\| user.id`; `EMPLOYEE` -> `403` jika `targetEmployeeId !== user.id`; `ADMIN` boleh akses semua |
| `GET /api/leave` | `requireAuth()` | `EMPLOYEE` dipaksa hanya `where.employeeId = user.id` (`403` jika query `employeeId !== user.id`); `ADMIN` boleh lihat semua atau filter `employeeId` |
| `POST /api/leave` | `requireAuth()` | `targetEmployeeId = body.employeeId \|\| user.id`; `EMPLOYEE` -> `403` jika `targetEmployeeId !== user.id`; `ADMIN` boleh ajukan sesuai aturan |
| `GET /api/leave/balance` | `requireAuth()` | Jika `employeeId` kosong pakai `user.id`; `EMPLOYEE` -> `403` jika `employeeId !== user.id`; `ADMIN` boleh akses semua |
| `POST /api/leave/[id]/approve` | `requireAdmin()` | Wajib pakai `reviewedById = session.id` (abaikan `body.reviewedById`; body kosong `{}` tetap sah) |
| `POST /api/leave/[id]/reject` | `requireAdmin()` | Wajib pakai `reviewedById = session.id` (abaikan `body.reviewedById`; body kosong `{}` tetap sah) |
| `GET /api/admin/recap` | `requireAdmin()` | Hanya `ADMIN` (berlaku untuk `format=json` dan `format=csv`) |

Pesan error `403` konsisten berbahasa Indonesia, misalnya: `"Anda tidak memiliki izin untuk mengakses data karyawan lain."`.

---

## 2. Route Map & Keputusan Deep Routes

### 2.1 Peta Rute Resmi
1. **`/login`** (`app/login/page.tsx`) - Halaman publik masuk akun (`email` + `password`, link ke `/signup`).
2. **`/signup`** (`app/signup/page.tsx`) - Halaman publik pendaftaran karyawan baru (`name`, `email`, `departmentId`, `password`, `confirmPassword`, link ke `/login`).
3. **`/`** (`app/page.tsx`) - **Employee Hub (Dasbor Karyawan)**:
   - Terproteksi (`EMPLOYEE` dan `ADMIN`).
   - Memuat seluruh alur kerja karyawan dalam satu hub terstruktur 2 kolom: absensi hari ini (`Clock In` / `Clock Out` + status hari ini), riwayat absensi 14 hari terakhir, profil karyawan, ringkasan saldo cuti, tombol `Ajukan Cuti` (modal), serta daftar pengajuan cuti saya.
4. **`/admin`** (`app/admin/page.tsx`) - **Admin Hub (Panel Admin HR)**:
   - Terproteksi (`ADMIN` only; `EMPLOYEE` dialihkan ke `/?notice=admin_only`).
   - Memuat 2 tab fungsional: Tab `Pengajuan Cuti` (filter status + modal `Setujui`/`Tolak`) dan Tab `Rekap Bulanan` (filter bulan `YYYY-MM`, filter departemen, tombol `Ekspor CSV`, dan tabel rekap).

### 2.2 Evaluasi Eksplisit Deep Routes
Kandidat deep routes yang dievaluasi:
- `/karyawan/absensi`
- `/karyawan/cuti`
- `/karyawan/saldo`
- `/admin/pengajuan`
- `/admin/rekap`

**Keputusan: `deepRoutesNeeded: false`**

**Alasan:**
- Prinsip desain *"If it fits in a card, do NOT create the route"* terpenuhi sepenuhnya di 2 hub utama:
  - Pada `/`, fitur absensi harian + riwayat 14 hari + daftar cuti berada di kolom utama (`lg:col-span-8`), sedangkan profil karyawan + 4 metrik saldo cuti + pemicu modal `Ajukan Cuti` berada di side rail (`lg:col-span-4`). Semua fitur muat rapi di atas/sekitar lipatan tanpa scroll berlebihan ataupun crowding.
  - Pada `/admin`, `Pengajuan Cuti` dan `Rekap Bulanan` sudah terpisah bersih via `Tabs` yang sinkron dalam satu halaman admin tanpa perlu duplikasi rute.
- Membuat `/karyawan/*` atau `/admin/pengajuan`, `/admin/rekap` hanya akan menciptakan navigasi terfragmentasi dan duplikasi komponen.
- **Konsekuensi eksekusi:** `@deep-routes` tidak dijalankan / memiliki 0 file, dan DILARANG membuat rute di luar `/`, `/admin`, `/login`, dan `/signup`.

---

## 3. Compact Layout Tokens (1120px Centered Shell)

### 3.1 Shell Luar Global
- **Container shell** (`components/header.tsx`, `components/footer.tsx`, `app/page.tsx`, `app/admin/page.tsx`, `app/login/page.tsx`, `app/signup/page.tsx`):
  - `mx-auto w-full max-w-[1120px] px-4 sm:px-6`
  - **DILARANG** memakai `max-w-7xl`, `max-w-6xl`, atau layout full-bleed pada layar `1920px` (harus tetap `1120px` terpusat).
- **Spacing vertikal `<main>` / page container:**
  - `py-6 sm:py-8`
- **Auth pages (`/login`, `/signup`):**
  - Shell luar tetap `mx-auto w-full max-w-[1120px] px-4 sm:px-6 py-8 sm:py-12`, berisi kartu form terpusat `mx-auto w-full max-w-[440px]`.

### 3.2 `/` Employee Hub (`app/page.tsx`)
- **Grid utama:** `grid grid-cols-1 lg:grid-cols-12 gap-6 items-start`
- **Main Column (`lg:col-span-8 space-y-6`):**
  1. `AttendanceSection`:
     - Kartu atas: `ClockActionCard` (jam WIB real-time `tabular-nums`, tombol `Clock In` & `Clock Out` `min-h-11`) dan `TodayStatusCard` (status hari ini dengan metrik maksimal 3 kolom desktop: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3`).
     - Kartu bawah: `AttendanceHistoryCard` (riwayat absensi 14 hari terakhir, tabel di desktop + kartu ringkas di mobile).
  2. `MyLeaveCard` / bagian daftar cuti dari `features/leave`:
     - Daftar pengajuan cuti karyawan (`MyLeaveList`) terbungkus rapi dalam `Card`.
- **Side Rail (`lg:col-span-4 space-y-6`):**
  1. **Kartu Profil Karyawan:** Inisial avatar, nama (`h1`), badge peran (`HR Admin` / `Karyawan`), `employeeCode`, departemen, email, dan tanggal bergabung (`joinDate`).
  2. **Kartu Saldo Cuti (`LeaveBalanceCard`):**
     - 4 metrik saldo (`Kuota Tahunan`, `Terpakai`, `Sedang Diajukan`, `Sisa Tersedia`) disusun dalam grid kompak `grid-cols-1 sm:grid-cols-2 gap-3` (aman di rail `~350px` tanpa melampaui batas maks 3 kolom).
     - Tombol aksi utama `Ajukan Cuti` (`w-full min-h-11`) yang membuka `LeaveRequestModal` (dengan pratinjau hari kerja & daftar hari libur nasional).
- **Aturan Grid Statistik:** Maksimal 3 kolom di desktop (`lg:grid-cols-3`), 2 kolom di tablet (`sm:grid-cols-2`), 1 kolom di mobile (`grid-cols-1`). Dilarang grid 4 kolom di layar kecil/sempit.

### 3.3 `/admin` Admin Hub (`app/admin/page.tsx`)
- Header halaman (`Panel Admin HR` + peninjau aktif dari sesi admin).
- 2 Tab dalam `AdminDashboard`:
  1. **Tab `Pengajuan Cuti` (`LeaveApprovalTab`):**
     - Filter status (`Semua`, `Menunggu`, `Disetujui`, `Ditolak`) dengan badge count kontras tinggi (`#0C47BD` di `#FFFFFF`).
     - Tabel pengajuan di dalam `Card` dengan wrapper `overflow-x-auto`, sticky `thead` (`sticky top-0 z-10 bg-[#FFFFFF]`), dan `min-w-[...]` kolom eksplisit agar teks tidak terpotong dan container tidak pernah melebar melebihi `1120px`.
     - Modal konfirmasi `Setujui` / `Tolak` tanpa field switcher manual (memakai sesi admin aktif).
  2. **Tab `Rekap Bulanan` (`MonthlyRecapTab`):**
     - Filter `Bulan Rekap` (`YYYY-MM`), `Filter Departemen`, tombol `Perbarui Rekap`, dan tombol `Ekspor CSV` (`min-h-11`, tanpa emoji).
     - Tabel rekap (`Kode`, `Nama`, `Departemen`, `Hari Kerja`, `Hadir`, `Terlambat`, `Total Telat`, `Cuti`, `Tanpa Keterangan`) di dalam `Card` dengan `overflow-x-auto`, sticky `thead`, `tabular-nums`, dan `min-w-[...]` kolom eksplisit.

### 3.4 Header & User Menu (`components/header.tsx`, `components/user-switcher.tsx`)
- Hapus dropdown demo User Switcher.
- Pada rute terautentikasi (`/`, `/admin`):
  - Tampilkan logo DigiDreams + link navigasi `Dasbor Karyawan` (`/`).
  - Tampilkan link `Admin HR` (`/admin`) **HANYA** jika `user?.role === 'ADMIN'`.
  - Di sisi kanan header (`UserSwitcher` direfaktor menjadi `UserMenu` / diekspor dengan nama kompatibel): tampilkan identitas user login (`user.name`, `user.employeeCode`, badge peran) dan tombol `Keluar` (`min-h-11`, memanggil `logout()`).
- Pada rute publik (`/login`, `/signup`):
  - Tampilkan header minimal (logo DigiDreams mengarah ke `/login`) tanpa nav terproteksi dan tanpa menu user.

---

## 4. Kontrak Shared Auth Context (`components/user-context.tsx`)

```ts
'use client';

export interface AuthUserDTO {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  departmentId: string;
  departmentName: string;
  role: 'EMPLOYEE' | 'ADMIN';
  annualLeaveQuota: number;
  joinDate: string; // YYYY-MM-DD
}

// Alias tipe untuk kompatibilitas modul existing
export type EmployeeDTO = AuthUserDTO;

export interface DepartmentDTO {
  id: string;
  name: string;
}

export interface AuthContextValue {
  user: AuthUserDTO | null;
  isLoading: boolean;
  error: string | null;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  // Alias kompatibilitas bertahap
  activeEmployee: AuthUserDTO | null;
  refreshEmployees: () => Promise<void>;
}

export function UserProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element;

export function useAuth(): AuthContextValue;
export function useActiveEmployee(): AuthContextValue;
```

**Catatan implementasi `UserProvider`:**
- Saat pathname adalah `/login` atau `/signup`, jangan paksa menampilkan banner error jika `/api/auth/me` mengembalikan `401`; set `user = null`, `error = null`, `isLoading = false`.
- `refreshSession()` memanggil `GET /api/auth/me` (`cache: 'no-store'`), memperbarui `user` (atau `null` pada `401`).
- `logout()` memanggil `POST /api/auth/logout`, mengosongkan `user = null`, lalu mengarahkan ke `/login` (`router.replace('/login')` + `router.refresh()`).
- Hapus penyimpanan `localStorage` `mini-hrs-active-employee-id` beserta seluruh fallback `EMP-001`.

---

## 5. Tabel Kepemilikan File Ketat (Disjoint File Ownership)

Setiap worker HANYA boleh mengedit/membuat file pada barisnya sendiri. Worker paralel tidak boleh menyentuh file milik worker lain.

| Worker | Tahap | Kepemilikan File Eksklusif | Catatan Batasan |
|---|---|---|---|
| `@setup-auth` | Tahap 1 | `package.json`, `.env.example`, `.env`, `prisma/schema.prisma`, `prisma/migrations/*_add_password_hash/*`, `prisma/seed.ts`, `README.md`, `lib/session-token.ts`, `lib/auth.ts`, `proxy.ts`, `components/user-context.tsx`, `app/api/auth/signup/route.ts`, `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`, `app/api/auth/me/route.ts`, `app/api/employees/route.ts`, `app/api/leave-types/route.ts`, `app/api/holidays/route.ts`, `app/api/attendance/route.ts`, `app/api/attendance/clock-in/route.ts`, `app/api/attendance/clock-out/route.ts`, `app/api/leave/route.ts`, `app/api/leave/balance/route.ts`, `app/api/admin/recap/route.ts`, `features/admin/action/leave-review.ts`, `lib/__tests__/auth.test.ts` (opsional) | JANGAN sentuh `lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, `lib/recap.ts`, `lib/__tests__/hris.test.ts`, `prisma/migrations/20261129072227_init/*`, `prisma/migrations/20261129073506_add_holidays/*` |
| `@layout-shell` | Tahap 2 (paralel setelah `@setup-auth`) | `app/layout.tsx`, `components/header.tsx`, `components/footer.tsx`, `components/user-switcher.tsx`, `app/login/page.tsx`, `app/signup/page.tsx`, `features/auth/components/LoginForm.tsx`, `features/auth/components/SignupForm.tsx`, `features/auth/action/auth.action.ts`, `features/auth/type.tsx`, `features/auth/index.ts` | Gunakan `max-w-[1120px] px-4 sm:px-6`. Pakai `useAuth()` dari `components/user-context.tsx`. Jangan edit `components/user-context.tsx` |
| `@employee-dashboard` | Tahap 2 (paralel setelah `@setup-auth`) | `app/page.tsx`, `features/attendance/components/*`, `features/attendance/hooks/*`, `features/attendance/action/*`, `features/attendance/lib/*`, `features/attendance/type.tsx`, `features/attendance/index.ts`, `features/leave/components/*`, `features/leave/hooks/*`, `features/leave/action/*`, `features/leave/lib/*`, `features/leave/type.tsx`, `features/leave/index.ts` | Gunakan `lg:grid-cols-12` (main `lg:col-span-8` + side rail `lg:col-span-4`), `max-w-[1120px]`. Tangani `?notice=admin_only` di dalam `<Suspense>` |
| `@admin-dashboard` | Tahap 2 (paralel setelah `@setup-auth`) | `app/admin/page.tsx`, `features/admin/components/*`, `features/admin/hooks/*`, `features/admin/action/admin.action.ts`, `features/admin/lib/*`, `features/admin/type.tsx`, `features/admin/index.ts` | JANGAN sentuh `features/admin/action/leave-review.ts`. Gunakan `max-w-[1120px]`, sticky `thead`, dan `min-w` kolom tabel eksplisit |
| `@deep-routes` | Kondisional | **TIDAK ADA (0 file)** | Karena `deepRoutesNeeded: false`, worker ini di-skip / dilarang membuat rute tambahan |
| `@ui-polish` | Tahap 3 (sekuensial setelah Tahap 2) | `app/globals.css`, `components/ui/*`, `components/toast-provider.tsx`, serta audit polish ringan pada komponen UI di `app/`, `components/`, `features/` | Patuhi `.agents/skills/apple-design/SKILL.md`, pertahankan `#1664FE`, `Plus Jakarta Sans`, `public/brand/*.png`. JANGAN ubah logika auth/API atau `lib/*.ts` |
| `@antislop-v2` | Tahap 4 (sekuensial setelah `@ui-polish`) | `anti-slop/audit-002-2026-11-29.md` dan perbaikan kontras/a11y/komentar pada `app/`, `components/`, `features/` | Jalankan `contrast-check.py`; nol em-dash (`—`); nol emoji; JANGAN sentuh `lib/*.ts`, `prisma/`, `app/api/` |
| `@verifier-v2` | Tahap 5 (sekuensial akhir) | **READ-ONLY** (hanya menulis laporan hasil ke board, tidak mengubah kode) | Verifikasi `prisma migrate status`, `tsc`, `lint`, `test` (23/23+), `build`, uji API auth/RBAC/CRUD, dan verifikasi layout `1120px` |

---

## 6. Aturan Preservasi Wajib

1. **Pure Domain Logic Bebas Prisma:**
   - File `lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, dan `lib/recap.ts` **TIDAK BOLEH DIUBAH** dan wajib tetap memiliki **0 impor Prisma**.
   - File `lib/__tests__/hris.test.ts` wajib tetap utuh dan seluruh **23/23** test Vitest (`npm run test`) harus tetap lulus.
2. **Kompatibilitas Next.js 16 (`cacheComponents: true`, `partialPrefetching: true`):**
   - **DILARANG** menambahkan `export const dynamic = 'force-dynamic'` di halaman atau route handler mana pun.
   - Route dinamis (`app/api/leave/[id]/approve/route.ts`, `app/api/leave/[id]/reject/route.ts`) wajib tetap memakai `const { id } = await context.params`.
   - Seluruh `GET` route handlers yang membaca DB atau cookie (`GET /api/auth/me`, `/api/employees`, `/api/departments`, `/api/leave-types`, `/api/holidays`, `/api/attendance`, `/api/leave`, `/api/leave/balance`, `/api/admin/recap`) wajib memanggil `await connection()` dari `'next/server'`.
   - Komponen klien yang membaca `useSearchParams()` atau session/data dinamis di `app/page.tsx`, `app/admin/page.tsx`, `app/login/page.tsx`, `app/signup/page.tsx` wajib dibungkus `<Suspense>`.
3. **Holiday & Database Resilience:**
   - Helper `findHolidays()` pada `lib/prisma.ts` tetap dipertahankan dan digunakan pada `POST /api/leave`, `GET /api/holidays`, serta `GET /api/admin/recap`.
4. **Identitas Merek & Struktur Feature:**
   - Pertahankan warna aksen tunggal `#1664FE`, font lokal `Plus Jakarta Sans` (`app/fonts/plus-jakarta-sans.woff2`), `app/icon.png`, serta `public/brand/digidreams-icon.png` dan `public/brand/digidreams-logo.png`.
   - Pertahankan konvensi folder fitur: `features/<feature>/{components,hooks,lib,action,type.tsx,index.ts}`.
   - Tetap patuhi anti-slop: nol em-dash (`—`), nol emoji sebagai ikon UI, semua kontrol interaktif `min-h-11` (`>= 44px`), dan 4 state lengkap (`Loading`, `Empty`, `Error`, `Loaded`).

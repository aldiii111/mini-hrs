# DigiDreams Mini-HRIS - Technical Plan & Shared Contracts

**Project Path:** `/home/aldi/workspace/apps/mini-hrs`  
**Stack:** Next.js `16.4.6` (`cacheComponents: true`, `partialPrefetching: true`), React `19.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), TypeScript `5` (`strict: true`), PostgreSQL + Prisma ORM, `pnpm@12.18.0`.

This document is the single source of truth for Phase 2 (Database & Core Pure Logic) and Phase 3 (API Routes, UI Primitives, Feature Modules, Tests). Do not diverge from the schemas, API payloads, TypeScript signatures, error messages, or visual specifications below.

---

## 0. Project Setup & Next.js 16 Technical Rules

### Planned Dependencies & Scripts
- **Runtime dependencies:** `prisma`, `@prisma/client`, `lucide-react` (and `pg` / `@prisma/adapter-pg` only if Prisma 7 is installed; standard Prisma 6 uses `DATABASE_URL` in `schema.prisma`).
- **Dev dependencies:** `tsx` (for running `prisma/seed.ts`), `vitest` (for unit/logic tests).
- **`package.json` scripts to add in Phase 2:**
  - `"test": "vitest run"`
  - `"db:push": "prisma db push"`
  - `"db:seed": "tsx prisma/seed.ts"`
  - `"db:studio": "prisma studio"`
- **Environment:** Create `.env.example` (committed) and `.env` (gitignored by `.env*`) with:
  ```env
  DATABASE_URL="postgresql://hris_user:hris_pass@localhost:5432/mini_hris?schema=public"
  ```

### Next.js 16 (`cacheComponents: true` + `partialPrefetching: true`) Mandatory Rules
Per `next.config.ts` and `node_modules/next/dist/docs/`:
1. **Do NOT use `export const dynamic = 'force-dynamic'`** anywhere (pages or route handlers). It causes build failures when `cacheComponents: true` is active.
2. **Dynamic route `params` are Promises:** In `/api/leave/[id]/approve/route.ts` and `/api/leave/[id]/reject/route.ts`, always type and await `context.params`:
   ```ts
   export async function POST(
     request: NextRequest,
     context: { params: Promise<{ id: string }> }
   ) {
     const { id } = await context.params;
     ...
   }
   ```
3. **Use `await connection()` from `'next/server'` on `GET` route handlers:** On parameterless `GET` routes that query the database (`/api/employees`, `/api/departments`, `/api/leave-types`), and recommended on all DB-backed `GET` route handlers (`/api/attendance`, `/api/leave`, `/api/leave/balance`, `/api/admin/recap`), call `await connection()` at the top of `GET` so `next build` defers execution to request time instead of failing prerender.
4. **Keep pages compatible with App Shell prerendering:**
   - Do not call `new Date()` unguarded during Server Component rendering outside `<Suspense>` / `'use client'`.
   - Keep `app/page.tsx` and `app/admin/page.tsx` rendering static shell headers plus Client Components (`AttendanceSection`, `LeaveSection`, `AdminDashboard`) wrapped in `<Suspense>` where appropriate.

---

## 1. Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  EMPLOYEE
  ADMIN
}

enum AttendanceStatus {
  ON_TIME
  LATE
}

enum LeaveCode {
  ANNUAL
  SICK
}

enum LeaveStatus {
  PENDING
  APPROVED
  REJECTED
}

model Department {
  id        String     @id @default(cuid())
  name      String     @unique
  employees Employee[]
}

model Employee {
  id               String         @id @default(cuid())
  employeeCode     String         @unique
  name             String
  email            String         @unique
  departmentId     String
  department       Department     @relation(fields: [departmentId], references: [id])
  role             Role           @default(EMPLOYEE)
  annualLeaveQuota Int            @default(12)
  joinDate         DateTime       @db.Date
  attendances      Attendance[]
  leaveRequests    LeaveRequest[] @relation("EmployeeLeaveRequests")
  reviewedLeaves   LeaveRequest[] @relation("ReviewedLeaveRequests")

  @@index([departmentId])
}

model Attendance {
  id          String           @id @default(cuid())
  employeeId  String
  employee    Employee         @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  workDate    DateTime         @db.Date
  clockIn     DateTime
  clockOut    DateTime?
  status      AttendanceStatus
  lateMinutes Int              @default(0)
  workMinutes Int?

  @@unique([employeeId, workDate])
  @@index([workDate])
}

model LeaveType {
  id             String         @id @default(cuid())
  code           LeaveCode      @unique
  name           String
  deductsBalance Boolean
  leaveRequests  LeaveRequest[]
}

model LeaveRequest {
  id            String      @id @default(cuid())
  requestNumber String      @unique
  employeeId    String
  employee      Employee    @relation("EmployeeLeaveRequests", fields: [employeeId], references: [id], onDelete: Cascade)
  leaveTypeId   String
  leaveType     LeaveType   @relation(fields: [leaveTypeId], references: [id])
  startDate     DateTime    @db.Date
  endDate       DateTime    @db.Date
  workingDays   Int
  reason        String
  status        LeaveStatus @default(PENDING)
  reviewedById  String?
  reviewedBy    Employee?   @relation("ReviewedLeaveRequests", fields: [reviewedById], references: [id])
  reviewedAt    DateTime?
  createdAt     DateTime    @default(now())

  @@index([employeeId, status])
  @@index([status, createdAt])
}
```

### Prisma Singleton (`lib/prisma.ts`)
- Export `prisma: PrismaClient` using `globalThis` singleton in development to avoid exhausting connection pools on HMR.

### Seed Data (`prisma/seed.ts`)
Idempotent `upsert` seeding:
- **4 Departments:** `Engineering`, `Product & Design`, `People & HR`, `Finance & Operations`.
- **2 Leave Types:**
  - `ANNUAL` -> `name: "Cuti Tahunan"`, `deductsBalance: true`
  - `SICK` -> `name: "Cuti Sakit"`, `deductsBalance: false`
- **6 Employees (5 `EMPLOYEE` + 1 `ADMIN`):**
  - `EMP-001` | Budi Santoso | `budi.santoso@digidreams.id` | `Engineering` | `EMPLOYEE` | quota `12` | joinDate `2024-03-01`
  - `EMP-002` | Siti Rahayu | `siti.rahayu@digidreams.id` | `Product & Design` | `EMPLOYEE` | quota `12` | joinDate `2024-06-15`
  - `EMP-003` | Andi Wijaya | `andi.wijaya@digidreams.id` | `Engineering` | `EMPLOYEE` | quota `12` | joinDate `2025-01-10`
  - `EMP-004` | Dewi Lestari | `dewi.lestari@digidreams.id` | `Finance & Operations` | `EMPLOYEE` | quota `12` | joinDate `2025-04-01`
  - `EMP-005` | Fajar Pratama | `fajar.pratama@digidreams.id` | `Product & Design` | `EMPLOYEE` | quota `12` | joinDate `2025-07-01`
  - `EMP-006` | Rina Kusuma | `rina.kusuma@digidreams.id` | `People & HR` | `ADMIN` | quota `12` | joinDate `2023-08-01`
- **Sample Attendance (5 hari kerja terakhir):** Seed absensi untuk **5 hari kerja terakhir (Senin-Jumat sebelum hari ini WIB)** bagi minimal 2 karyawan (`EMP-001` dan `EMP-002`) dengan campuran status `ON_TIME` (mis. `07:55` WIB) dan `LATE` (mis. `08:22` WIB, `lateMinutes: 22`). JANGAN mengisi absensi untuk hari ini WIB agar tombol Clock In langsung bisa diuji secara live.
- **Sample Leave Request (1 `PENDING`):** Seed 1 pengajuan cuti berstatus `PENDING` dengan nomor `LV-2026-001` (mis. `EMP-002`, `ANNUAL`, tanggal hari kerja di masa depan dalam tahun 2026) agar Admin HR langsung memiliki item untuk disetujui/ditolak.

---

## 2. API Contract

All error responses use JSON format:
```json
{ "error": "Pesan error dalam bahasa Indonesia." }
```

### Shared DTO Shapes
```ts
export interface EmployeeDTO {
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

export interface DepartmentDTO {
  id: string;
  name: string;
}

export interface LeaveTypeDTO {
  id: string;
  code: 'ANNUAL' | 'SICK';
  name: string;
  deductsBalance: boolean;
}

export interface AttendanceDTO {
  id: string;
  employeeId: string;
  workDate: string;          // YYYY-MM-DD
  clockIn: string;           // ISO 8601
  clockOut: string | null;   // ISO 8601 | null
  clockInWib: string;        // "HH:mm"
  clockOutWib: string | null;// "HH:mm" | null
  status: 'ON_TIME' | 'LATE';
  lateMinutes: number;
  workMinutes: number | null;
}

export interface LeaveBalanceDTO {
  year: number;
  quota: number;
  used: number;
  pending: number;
  remaining: number; // quota - used
  available: number; // quota - used - pending
}

export interface LeaveRequestDTO {
  id: string;
  requestNumber: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeCode: 'ANNUAL' | 'SICK';
  leaveTypeName: string;
  deductsBalance: boolean;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  workingDays: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedById: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null; // ISO 8601 | null
  createdAt: string;         // ISO 8601
}
```

### Endpoints

#### 1. `GET /api/employees`
- **Next.js 16:** Call `await connection()`.
- **Query (optional):** `?departmentId=...&role=EMPLOYEE|ADMIN`
- **200 OK:** `{ employees: EmployeeDTO[] }` ordered by `employeeCode` ascending.
- **400 Bad Request:** `{ error: "Filter role tidak valid." }` (if `role` query param is provided and not `EMPLOYEE` or `ADMIN`).

#### 2. `GET /api/departments`
- **Next.js 16:** Call `await connection()`.
- **200 OK:** `{ departments: DepartmentDTO[] }` ordered by `name` ascending.

#### 3. `GET /api/leave-types`
- **Next.js 16:** Call `await connection()`.
- **200 OK:** `{ leaveTypes: LeaveTypeDTO[] }` ordered by `code` ascending (`ANNUAL`, `SICK`).

#### 4. `GET /api/attendance?employeeId=...&days=14`
- **Next.js 16:** Call `await connection()`.
- **Query:** `employeeId` (required), `days` (optional, integer `1..60`, default `14`).
- **200 OK:** `{ today: AttendanceDTO | null, history: AttendanceDTO[] }`
  - `today`: record where `workDate === todayWib`, else `null`.
  - `history`: attendance records for the employee within the last `days` calendar days (inclusive of `todayWib`), ordered by `workDate` descending.
- **400 Bad Request:** `{ error: "employeeId wajib diisi." }` or `{ error: "Parameter days harus berupa angka antara 1 sampai 60." }`
- **404 Not Found:** `{ error: "Karyawan tidak ditemukan." }`

#### 5. `POST /api/attendance/clock-in`
- **Body:** `{ "employeeId": "string" }`
- **Logic:**
  1. Validate `employeeId` (400 `"employeeId wajib diisi."` or `"Format body JSON tidak valid."`).
  2. Verify employee exists (404 `"Karyawan tidak ditemukan."`).
  3. Query today's attendance (`workDate = parseDateOnlyToUtc(todayWib)`) and employee's `APPROVED` leaves overlapping `todayWib`.
  4. Call `evaluateClockIn({ now: new Date(), existingTodayAttendance, approvedLeaves })`.
- **201 Created:** `{ attendance: AttendanceDTO }`
- **400 Bad Request:** `{ error: "Clock in tidak dapat dilakukan pada hari libur akhir pekan." }` (`WEEKEND_REJECTED`)
- **404 Not Found:** `{ error: "Karyawan tidak ditemukan." }`
- **409 Conflict:**
  - `{ error: "Anda sudah melakukan clock in hari ini." }` (`ALREADY_CLOCKED_IN` or Prisma `P2002`)
  - `{ error: "Anda sedang dalam masa cuti yang disetujui hari ini." }` (`ON_APPROVED_LEAVE`)

#### 6. `POST /api/attendance/clock-out`
- **Body:** `{ "employeeId": "string" }`
- **Logic:** Calls `evaluateClockOut({ now: new Date(), existingTodayAttendance })`.
- **200 OK:** `{ attendance: AttendanceDTO }`
- **400 Bad Request:** `{ error: "employeeId wajib diisi." }` or `{ error: "Anda belum melakukan clock in hari ini." }`
- **404 Not Found:** `{ error: "Karyawan tidak ditemukan." }`
- **409 Conflict:** `{ error: "Anda sudah melakukan clock out hari ini." }`

#### 7. `GET /api/leave?employeeId=...&status=...`
- **Next.js 16:** Call `await connection()`.
- **Query (optional):** `employeeId`, `status` (`PENDING | APPROVED | REJECTED`).
- **200 OK:** `{ requests: LeaveRequestDTO[] }` ordered by `createdAt` descending.
- **400 Bad Request:** `{ error: "Status pengajuan cuti tidak valid." }`

#### 8. `POST /api/leave`
- **Body:**
  ```json
  {
    "employeeId": "string",
    "leaveTypeId": "string",
    "startDate": "YYYY-MM-DD",
    "endDate": "YYYY-MM-DD",
    "reason": "string"
  }
  ```
- **Logic:**
  1. Validate non-empty `employeeId`, `leaveTypeId`, `startDate`, `endDate`, `reason`.
  2. Verify employee and leaveType exist.
  3. Inside `prisma.$transaction`:
     - Fetch employee's existing leave requests (with `leaveType.deductsBalance`).
     - Validate via `validateLeaveRequest({ ..., todayWib: getTodayWibString() })` (`lib/leave.ts`).
     - Generate `requestNumber` using `formatRequestNumber(year, nextSeq)` by inspecting max sequence for `LV-${year}-` in that year.
     - Insert `LeaveRequest` with `status: 'PENDING'`.
     - Return created request + updated `LeaveBalanceDTO` for that `year`.
- **201 Created:** `{ request: LeaveRequestDTO, balance: LeaveBalanceDTO }`
- **400 Bad Request:**
  - Missing fields: `"Data pengajuan cuti tidak lengkap."`
  - Invalid date format: `"Format tanggal harus YYYY-MM-DD."`
  - `endDate < startDate`: `"Tanggal selesai tidak boleh sebelum tanggal mulai."`
  - `startDate < todayWib`: `"Tanggal mulai tidak boleh di masa lalu."`
  - `startYear !== endYear`: `"Pengajuan cuti tidak boleh lintas tahun."`
  - Zero working days: `"Rentang tanggal tidak memiliki hari kerja."`
  - Empty reason: `"Alasan pengajuan cuti wajib diisi."`
  - Insufficient balance: `"Saldo cuti tidak cukup: tersisa X hari, diajukan Y hari."`
- **404 Not Found:** `"Karyawan tidak ditemukan."` or `"Jenis cuti tidak ditemukan."`
- **409 Conflict:** `"Tanggal cuti bertumpuk dengan pengajuan yang sudah ada."`

#### 9. `GET /api/leave/balance?employeeId=...&year=2026`
- **Next.js 16:** Call `await connection()`.
- **Query:** `employeeId` (required), `year` (optional, default current WIB year).
- **Logic:** Calls `calculateLeaveBalance(employee.annualLeaveQuota, year, records)`.
- **200 OK:** `{ year, quota, used, pending, remaining, available }`
  - `remaining = quota - used`
  - `available = quota - used - pending`
- **400 Bad Request:** `{ error: "employeeId wajib diisi." }` or `{ error: "Parameter year tidak valid." }`
- **404 Not Found:** `{ error: "Karyawan tidak ditemukan." }`

#### 10. `POST /api/leave/[id]/approve`
- **Next.js 16:** `const { id } = await context.params`.
- **Body:** `{ "reviewedById": "string" }`
- **Logic:**
  1. Validate `reviewedById` (400 `"reviewedById wajib diisi."`).
  2. Verify reviewer exists (404 `"Reviewer tidak ditemukan."`) and has `role === 'ADMIN'` (403 `"Hanya Admin HR yang dapat menyetujui pengajuan cuti."`).
  3. Inside `prisma.$transaction`:
     - Fetch leave request by `id` with `employee` and `leaveType` (404 `"Pengajuan cuti tidak ditemukan."`).
     - `validateLeaveReviewTransition(request.status, 'APPROVED')` -> 409 `"Pengajuan cuti sudah diproses sebelumnya."`.
     - If `leaveType.deductsBalance`, sum employee's `APPROVED` `workingDays` in `requestYear` and call `validateApprovalBalance(...)` -> 400 `"Saldo cuti karyawan tidak mencukupi: tersisa X hari, diajukan Y hari."`.
     - Update `status: 'APPROVED'`, `reviewedById`, `reviewedAt: new Date()`.
- **200 OK:** `{ request: LeaveRequestDTO }`

#### 11. `POST /api/leave/[id]/reject`
- **Next.js 16:** `const { id } = await context.params`.
- **Body:** `{ "reviewedById": "string" }`
- **Logic:**
  1. Validate `reviewedById` (400 `"reviewedById wajib diisi."`).
  2. Verify reviewer exists (404 `"Reviewer tidak ditemukan."`) and has `role === 'ADMIN'` (403 `"Hanya Admin HR yang dapat menolak pengajuan cuti."`).
  3. Inside `prisma.$transaction`:
     - Fetch leave request by `id` (404 `"Pengajuan cuti tidak ditemukan."`).
     - `validateLeaveReviewTransition(request.status, 'REJECTED')` -> 409 `"Pengajuan cuti sudah diproses sebelumnya."`.
     - Update `status: 'REJECTED'`, `reviewedById`, `reviewedAt: new Date()`.
- **200 OK:** `{ request: LeaveRequestDTO }`

#### 12. `GET /api/admin/recap?month=YYYY-MM&departmentId=...`
- **Next.js 16:** Call `await connection()`.
- **Query:** `month` (optional, default current WIB `YYYY-MM`), `departmentId` (optional).
- **200 OK:**
  ```json
  {
    "month": "2026-12",
    "workingDays": 23,
    "rows": [
      {
        "employeeId": "string",
        "employeeCode": "EMP-001",
        "name": "Budi Santoso",
        "departmentName": "Engineering",
        "workingDays": 23,
        "hadir": 19,
        "terlambat": 2,
        "totalLateMinutes": 24,
        "cuti": 3,
        "tanpaKeterangan": 1
      }
    ]
  }
  ```
- **400 Bad Request:** `{ error: "Format bulan harus YYYY-MM." }`

---

## 3. Shared TypeScript Contracts (Exact Signatures)

All `lib/*` business modules (`lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, `lib/recap.ts`) MUST remain **pure TypeScript with zero Prisma imports** so unit tests run directly without a database.

### 3.1 `lib/time.ts`
```ts
export const WIB_TIMEZONE = 'Asia/Jakarta' as const;

export interface WibParts {
  year: number;
  month: number;      // 1-12
  day: number;        // 1-31
  hour: number;       // 0-23
  minute: number;     // 0-59
  second: number;     // 0-59
  dateStr: string;    // "YYYY-MM-DD"
  timeStr: string;    // "HH:mm"
  dayOfWeek: number;  // 0 (Sunday) - 6 (Saturday)
}

export interface MonthWorkingDaysRange {
  month: string;             // "YYYY-MM"
  startDate: string;         // "YYYY-MM-DD"
  endDate: string;           // "YYYY-MM-DD"
  workingDayDates: string[]; // sorted "YYYY-MM-DD"
  workingDays: number;
}

export function getWibParts(date: Date): WibParts;
export function formatWibDate(date: Date): string;
export function formatWibTime(date: Date): string;
export function getTodayWibString(now?: Date): string;
export function isWeekendDateString(dateStr: string): boolean;
export function parseDateOnlyToUtc(dateStr: string): Date;
export function formatDateOnlyFromUtc(date: Date): string;
export function countWorkingDays(
  startStr: string,
  endStr: string,
  holidays?: ReadonlySet<string> | readonly string[]
): number;
export function getMonthWorkingDaysRange(
  monthStr: string,
  todayWibStr: string,
  holidays?: ReadonlySet<string> | readonly string[]
): MonthWorkingDaysRange;
```
**Implementation notes:**
- `getWibParts` must use `Intl.DateTimeFormat` with `timeZone: WIB_TIMEZONE` (independent of server OS timezone).
- `parseDateOnlyToUtc` must strictly validate `/^\d{4}-\d{2}-\d{2}$/` and reject impossible calendar dates (e.g., `2026-02-30`) by throwing an `Error('Format tanggal harus YYYY-MM-DD.')`.
- `countWorkingDays` is inclusive of `startStr` and `endStr`, returns `0` if `endStr < startStr`, and excludes Saturday (`6`), Sunday (`0`), and any date in `holidays`.
- `getMonthWorkingDaysRange`:
  - Validates `monthStr` matches `/^\d{4}-(0[1-9]|1[0-2])$/`.
  - For past months (`monthStr < todayWibStr.slice(0, 7)`): full month (`01`..last day).
  - For current month (`monthStr === todayWibStr.slice(0, 7)`): `01`..`todayWibStr`.
  - For future months (`monthStr > todayWibStr.slice(0, 7)`): `workingDayDates: []`, `workingDays: 0`.

### 3.2 `lib/attendance.ts` (Pure, zero Prisma imports)
```ts
export const WORK_START_HOUR_WIB = 8;
export const WORK_START_MINUTE_WIB = 0;
export const LATE_THRESHOLD_SECONDS_WIB = 8 * 3600 + 16 * 60; // 08:16:00 WIB

export type AttendanceStatus = 'ON_TIME' | 'LATE';

export interface ExistingAttendanceForDay {
  id: string;
  workDate: string; // "YYYY-MM-DD"
  clockIn: Date;
  clockOut: Date | null;
}

export interface ApprovedLeaveInterval {
  startDate: string; // "YYYY-MM-DD"
  endDate: string;   // "YYYY-MM-DD"
}

export interface EvaluateClockInInput {
  now: Date;
  existingTodayAttendance: ExistingAttendanceForDay | null;
  approvedLeaves?: readonly ApprovedLeaveInterval[];
}

export type EvaluateClockInResult =
  | {
      ok: true;
      workDate: string; // "YYYY-MM-DD" in WIB
      workDateUtc: Date;
      clockIn: Date;
      status: AttendanceStatus;
      lateMinutes: number;
    }
  | {
      ok: false;
      code: 'WEEKEND_REJECTED' | 'ON_APPROVED_LEAVE' | 'ALREADY_CLOCKED_IN';
      statusCode: 400 | 409;
      error: string;
    };

export interface EvaluateClockOutInput {
  now: Date;
  existingTodayAttendance: ExistingAttendanceForDay | null;
}

export type EvaluateClockOutResult =
  | {
      ok: true;
      clockOut: Date;
      workMinutes: number;
    }
  | {
      ok: false;
      code: 'NOT_CLOCKED_IN' | 'ALREADY_CLOCKED_OUT';
      statusCode: 400 | 409;
      error: string;
    };

export function evaluateClockIn(input: EvaluateClockInInput): EvaluateClockInResult;
export function evaluateClockOut(input: EvaluateClockOutInput): EvaluateClockOutResult;
```
**Business rules:**
- `evaluateClockIn`:
  1. Get WIB parts of `now`. `workDate = parts.dateStr`.
  2. If `isWeekendDateString(workDate)` -> `{ ok: false, code: 'WEEKEND_REJECTED', statusCode: 400, error: 'Clock in tidak dapat dilakukan pada hari libur akhir pekan.' }`.
  3. If `approvedLeaves?.some((l) => l.startDate <= workDate && workDate <= l.endDate)` -> `{ ok: false, code: 'ON_APPROVED_LEAVE', statusCode: 409, error: 'Anda sedang dalam masa cuti yang disetujui hari ini.' }`.
  4. If `existingTodayAttendance !== null` -> `{ ok: false, code: 'ALREADY_CLOCKED_IN', statusCode: 409, error: 'Anda sudah melakukan clock in hari ini.' }`.
  5. Compute `secondsSinceMidnightWib = parts.hour * 3600 + parts.minute * 60 + parts.second`.
  6. Work start is `08:00:00` WIB (`8 * 3600 = 28800` seconds). Threshold for late is `>= 08:16:00` WIB (`8 * 3600 + 16 * 60 = 29760` seconds):
     - If `secondsSinceMidnightWib < 29760` (e.g. `07:55:00`, `08:15:59`) -> `status = 'ON_TIME'`, `lateMinutes = 0`.
     - If `secondsSinceMidnightWib >= 29760` (e.g. `08:16:00`, `09:05:30`) -> `status = 'LATE'`, `lateMinutes = Math.floor((secondsSinceMidnightWib - 8 * 3600) / 60)` (e.g. `08:16:00` -> `16`, `09:05:30` -> `65`).
- `evaluateClockOut`:
  - If `existingTodayAttendance === null` -> `{ ok: false, code: 'NOT_CLOCKED_IN', statusCode: 400, error: 'Anda belum melakukan clock in hari ini.' }`.
  - If `existingTodayAttendance.clockOut !== null` -> `{ ok: false, code: 'ALREADY_CLOCKED_OUT', statusCode: 409, error: 'Anda sudah melakukan clock out hari ini.' }`.
  - `workMinutes = Math.max(0, Math.floor((now.getTime() - existingTodayAttendance.clockIn.getTime()) / 60000))`.

### 3.3 `lib/leave.ts` (Pure, zero Prisma imports)
```ts
export type LeaveCode = 'ANNUAL' | 'SICK';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveBalanceInputRecord {
  status: LeaveStatus;
  workingDays: number;
  deductsBalance: boolean;
  year: number;
}

export interface LeaveBalanceSummary {
  year: number;
  quota: number;
  used: number;
  pending: number;
  remaining: number; // quota - used
  available: number; // quota - used - pending
}

export interface LeaveDateInterval {
  id?: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;   // "YYYY-MM-DD"
  status: LeaveStatus;
}

export interface ValidateLeaveRequestInput {
  startDate: string;
  endDate: string;
  todayWib: string; // "YYYY-MM-DD"
  reason: string;
  deductsBalance: boolean;
  annualQuota: number;
  existingRequests: readonly LeaveBalanceInputRecord[];
  existingIntervals: readonly LeaveDateInterval[];
  holidays?: ReadonlySet<string> | readonly string[];
}

export type ValidateLeaveRequestResult =
  | {
      ok: true;
      workingDays: number;
      year: number;
      projectedBalance: LeaveBalanceSummary;
    }
  | {
      ok: false;
      code:
        | 'INVALID_DATE_FORMAT'
        | 'END_BEFORE_START'
        | 'START_IN_PAST'
        | 'CROSS_YEAR'
        | 'ZERO_WORKING_DAYS'
        | 'EMPTY_REASON'
        | 'DATE_OVERLAP'
        | 'INSUFFICIENT_BALANCE';
      statusCode: 400 | 409;
      error: string;
    };

export function calculateLeaveBalance(
  quota: number,
  year: number,
  records: readonly LeaveBalanceInputRecord[]
): LeaveBalanceSummary;

export function hasDateOverlap(
  startDate: string,
  endDate: string,
  existingIntervals: readonly LeaveDateInterval[]
): boolean;

export function formatRequestNumber(year: number, seq: number): string;

export function validateLeaveRequest(
  input: ValidateLeaveRequestInput
): ValidateLeaveRequestResult;
```
**Exact Error Messages & Rules:**
- `hasDateOverlap`: Checks only `status === 'PENDING' || status === 'APPROVED'` (`REJECTED` does not block). Overlap exists when `interval.startDate <= endDate && interval.endDate >= startDate`.
- `formatRequestNumber(2026, 1)` -> `'LV-2026-001'`.
- `validateLeaveRequest`:
  1. Invalid `startDate`, `endDate`, or `todayWib` -> `statusCode: 400`, `code: 'INVALID_DATE_FORMAT'`, `"Format tanggal harus YYYY-MM-DD."`
  2. `endDate < startDate` -> `statusCode: 400`, `code: 'END_BEFORE_START'`, `"Tanggal selesai tidak boleh sebelum tanggal mulai."`
  3. `startDate < todayWib` -> `statusCode: 400`, `code: 'START_IN_PAST'`, `"Tanggal mulai tidak boleh di masa lalu."`
  4. `startDate.slice(0, 4) !== endDate.slice(0, 4)` -> `statusCode: 400`, `code: 'CROSS_YEAR'`, `"Pengajuan cuti tidak boleh lintas tahun."`
  5. `workingDays === 0` -> `statusCode: 400`, `code: 'ZERO_WORKING_DAYS'`, `"Rentang tanggal tidak memiliki hari kerja."`
  6. `reason.trim().length === 0` -> `statusCode: 400`, `code: 'EMPTY_REASON'`, `"Alasan pengajuan cuti wajib diisi."`
  7. `hasDateOverlap(...)` -> `statusCode: 409`, `code: 'DATE_OVERLAP'`, `"Tanggal cuti bertumpuk dengan pengajuan yang sudah ada."`
  8. If `deductsBalance && workingDays > currentBalance.available` -> `statusCode: 400`, `code: 'INSUFFICIENT_BALANCE'`, **exact string:**
     `` `Saldo cuti tidak cukup: tersisa ${currentBalance.available} hari, diajukan ${workingDays} hari.` ``

### 3.4 `lib/recap.ts` (Pure, zero Prisma imports)
```ts
import type { LeaveStatus } from './leave';

export interface RecapEmployeeInput {
  employeeId: string;
  employeeCode: string;
  name: string;
  departmentName: string;
  joinDate: string; // "YYYY-MM-DD"
}

export interface RecapAttendanceInput {
  employeeId: string;
  workDate: string; // "YYYY-MM-DD"
  status: 'ON_TIME' | 'LATE';
  lateMinutes: number;
}

export interface RecapApprovedLeaveInput {
  employeeId: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;   // "YYYY-MM-DD"
}

export interface MonthlyRecapRow {
  employeeId: string;
  employeeCode: string;
  name: string;
  departmentName: string;
  workingDays: number;
  hadir: number;
  terlambat: number;
  totalLateMinutes: number;
  cuti: number;
  tanpaKeterangan: number;
}

export interface MonthlyRecapResult {
  month: string; // "YYYY-MM"
  workingDays: number;
  rows: MonthlyRecapRow[];
}

export interface CalculateMonthlyRecapInput {
  month: string;
  todayWibStr: string;
  employees: readonly RecapEmployeeInput[];
  attendances: readonly RecapAttendanceInput[];
  approvedLeaves: readonly RecapApprovedLeaveInput[];
  holidays?: ReadonlySet<string> | readonly string[];
}

export type LeaveReviewTransitionResult =
  | { ok: true }
  | { ok: false; code: 'INVALID_STATUS_TRANSITION'; error: string };

export interface ValidateApprovalBalanceInput {
  quota: number;
  usedInYear: number;
  requestWorkingDays: number;
  deductsBalance: boolean;
}

export type ApprovalBalanceResult =
  | { ok: true }
  | { ok: false; code: 'INSUFFICIENT_BALANCE'; error: string };

export function calculateMonthlyRecap(
  input: CalculateMonthlyRecapInput
): MonthlyRecapResult;

export function validateLeaveReviewTransition(
  currentStatus: LeaveStatus,
  targetStatus: 'APPROVED' | 'REJECTED'
): LeaveReviewTransitionResult;

export function validateApprovalBalance(
  input: ValidateApprovalBalanceInput
): ApprovalBalanceResult;
```
**Business rules & invariant:**
- For each employee, effective working dates are those in `getMonthWorkingDaysRange(month, todayWibStr, holidays).workingDayDates` where `date >= employee.joinDate`.
- `hadir`: count of unique effective working dates with an attendance record (`ON_TIME` or `LATE`).
- `terlambat`: count of unique effective working dates with `status === 'LATE'`.
- `totalLateMinutes`: sum of `lateMinutes` on those dates.
- `cuti`: count of unique effective working dates covered by `approvedLeaves` that do NOT already have an attendance record.
- `tanpaKeterangan = Math.max(0, row.workingDays - hadir - cuti)`.
- **Invariant:** `hadir + cuti + tanpaKeterangan === row.workingDays`.
- `validateLeaveReviewTransition`: only `PENDING` can transition to `APPROVED` or `REJECTED`; otherwise `{ ok: false, code: 'INVALID_STATUS_TRANSITION', error: 'Pengajuan cuti sudah diproses sebelumnya.' }`.
- `validateApprovalBalance`: if `deductsBalance && requestWorkingDays > (quota - usedInYear)`, returns `{ ok: false, code: 'INSUFFICIENT_BALANCE', error: \`Saldo cuti karyawan tidak mencukupi: tersisa ${Math.max(0, quota - usedInYear)} hari, diajukan ${requestWorkingDays} hari.\` }`.

### 3.5 UI Primitives & Context Contracts (`components/*`)
- **`components/ui/button.tsx`**: `Button` (`variant?: 'primary' | 'secondary' | 'ghost' | 'danger'`, `size?: 'sm' | 'md' | 'lg'`, `loading?: boolean`, min height `44px` via `min-h-11`).
- **`components/ui/card.tsx`**: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`.
- **`components/ui/badge.tsx`**: `Badge` (`variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent'`).
- **`components/ui/modal.tsx`**: `Modal` (`open: boolean`, `onClose: () => void`, `title: string`, `description?: string`, `children: React.ReactNode`, `footer?: React.ReactNode`).
- **`components/ui/input.tsx`**: `Input` (`label?: string`, `error?: string`, `helperText?: string`, `min-h-11`).
- **`components/ui/select.tsx`**: `Select` (`label?: string`, `error?: string`, `options: Array<{ value: string; label: string }>`, `min-h-11`).
- **`components/ui/textarea.tsx`**: `Textarea` (`label?: string`, `error?: string`).
- **`components/ui/empty-state.tsx`**: `EmptyState` (`icon?: React.ReactNode`, `title: string`, `description: string`, `action?: React.ReactNode`).
- **`components/ui/skeleton.tsx`**: `Skeleton` (`className?: string`).
- **`components/ui/index.ts`**: Re-exports all UI primitives.
- **`components/user-context.tsx`**:
  ```ts
  export interface UserContextValue {
    employees: EmployeeDTO[];
    activeEmployee: EmployeeDTO | null;
    adminEmployee: EmployeeDTO | null;
    setActiveEmployeeId: (employeeId: string) => void;
    isLoading: boolean;
    error: string | null;
    refreshEmployees: () => Promise<void>;
  }
  export function UserProvider({ children }: { children: React.ReactNode }): JSX.Element;
  export function useActiveEmployee(): UserContextValue;
  ```
- **`components/toast-provider.tsx`**:
  ```ts
  export interface ToastInput {
    type: 'success' | 'error' | 'info';
    title: string;
    description?: string;
  }
  export interface ToastContextValue {
    showToast: (toast: ToastInput) => void;
  }
  export function ToastProvider({ children }: { children: React.ReactNode }): JSX.Element;
  export function useToast(): ToastContextValue;
  ```
- **`components/user-switcher.tsx`**: `UserSwitcher` (dropdown pemilih karyawan aktif yang terhubung ke `useActiveEmployee()`).
- **`components/header.tsx`**: `Header` (top navigation bar `/` `"Dasbor Karyawan"`, `/admin` `"Admin HR"`, dan `UserSwitcher`).

### 3.6 Feature Component Contracts (`features/*`)
- **`features/attendance/AttendanceSection.tsx`**:
  ```ts
  export interface AttendanceSectionProps {
    employeeId: string;
    employeeName: string;
  }
  export function AttendanceSection(props: AttendanceSectionProps): JSX.Element;
  ```
- **`features/leave/LeaveSection.tsx`**:
  ```ts
  export interface LeaveSectionProps {
    employeeId: string;
    onBalanceChanged?: () => void;
  }
  export function LeaveSection(props: LeaveSectionProps): JSX.Element;
  ```
- **`features/admin/AdminDashboard.tsx`**:
  ```ts
  export interface AdminDashboardProps {
    reviewerId: string;
    reviewerName: string;
  }
  export function AdminDashboard(props: AdminDashboardProps): JSX.Element;
  ```

---

## 4. Page Map & Apple HIG + Anti-Slop Design System

### Page Map
1. **`/` (`app/page.tsx`) - Dasbor Karyawan**:
   - Header konteks karyawan aktif (Nama, Kode Karyawan, Departemen).
   - **AttendanceSection**: Jam WIB real-time (`tabular-nums`), status kehadiran hari ini, tombol aksi utama `Clock In` / `Clock Out`, dan tabel riwayat absensi 14 hari terakhir.
   - **LeaveSection**: Ringkasan saldo cuti (`Kuota Tahunan`, `Terpakai`, `Menunggu`, `Tersedia`), tombol `Ajukan Cuti` yang membuka `Modal` pengajuan cuti (dengan pratinjau hari kerja otomatis), dan daftar riwayat pengajuan cuti karyawan.
2. **`/admin` (`app/admin/page.tsx`) - Panel Admin HR**:
   - Menampilkan identitas Admin HR peninjau (`reviewerName`). Jika pengguna sedang memilih karyawan non-admin di header switcher, sediakan banner jelas dengan tombol 1-klik beralih ke akun Admin HR (`EMP-006`).
   - **Tab 1: Pengajuan Cuti**: Filter status (`Semua`, `Menunggu`, `Disetujui`, `Ditolak`), tabel/kartu pengajuan semua karyawan dengan aksi `Setujui` dan `Tolak` pada baris `PENDING`.
   - **Tab 2: Rekap Bulanan**: Filter bulan (`YYYY-MM`, default bulan WIB saat ini) dan filter departemen, serta tabel rekap (`Kode`, `Nama`, `Departemen`, `Hari Kerja`, `Hadir`, `Terlambat`, `Total Telat`, `Cuti`, `Tanpa Keterangan`).

### Visual Tokens & Anti-Slop Checklist
- **Background:** `#F5F5F7`
- **Card Surface:** `#FFFFFF` dengan border hairline `1px solid #E5E5EA`, radius `16px` (`rounded-2xl`), padding `24px` (`p-6`), tanpa shadow berlebihan.
- **Text:** Primary `#1D1D1F`, Secondary `#6E6E73`.
- **Single Accent Color:** `#0071E3` (hover `#0077ED`, active `#0062C4`).
- **Semantic Status Tokens:**
  - `ON_TIME` / `APPROVED` (Success): text `#1D7A34`, bg `#EAF8EE`
  - `LATE` / `PENDING` (Warning): text `#9A5B00`, bg `#FFF5E5`
  - `REJECTED` / Error (Danger): text `#C62828`, bg `#FEECEC`
- **Typography:** System font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif`) pada `app/globals.css`, kelas `tabular-nums` pada semua jam, menit telat, durasi kerja, tanggal, kuota cuti, dan angka tabel.
- **8pt Spacing Grid:** `4px`, `8px`, `16px`, `24px`, `32px`, `48px`.
- **Touch Target:** Minimal `44px` (`min-h-11`) untuk semua tombol, tab, input, dan select.
- **Larangan Keras (Anti-Slop):**
  - DILARANG gradasi ungu/biru mencolok atau dekorasi glassmorphism berlebihan.
  - DILARANG memakai emoji sebagai ikon UI (gunakan SVG minimal kustom atau `lucide-react` secara konsisten dan bersih).
  - DILARANG memakai karakter em-dash (`—`) di UI maupun teks; gunakan tanda hubung standar (`-`) atau `s.d.` untuk rentang tanggal.
  - Wajib menangani 4 state di setiap komponen data: **Loading (Skeleton)**, **Empty (`EmptyState`)**, **Error (pesan + tombol Coba Lagi)**, dan **Loaded**.

---

## 5. 19 Test Scenarios (Mandatory Specification)

File unit test (`tests/hris.test.ts`) wajib memverifikasi 19 skenario berikut dengan input dan expected output persis:

1. **Clock In `07:55:00` WIB -> `ON_TIME`, `lateMinutes: 0`:**  
   Input: `evaluateClockIn({ now: new Date('2026-11-30T00:55:00.000Z'), existingTodayAttendance: null })` (`07:55:00` WIB, Senin)  
   Expected: `ok: true`, `status: 'ON_TIME'`, `lateMinutes: 0`.
2. **Clock In `08:15:59` WIB -> `ON_TIME`, `lateMinutes: 0`:**  
   Input: `evaluateClockIn({ now: new Date('2026-11-30T01:15:59.000Z'), existingTodayAttendance: null })` (`08:15:59` WIB, Senin)  
   Expected: `ok: true`, `status: 'ON_TIME'`, `lateMinutes: 0`.
3. **Clock In `08:16:00` WIB -> `LATE`, `lateMinutes: 16`:**  
   Input: `evaluateClockIn({ now: new Date('2026-11-30T01:16:00.000Z'), existingTodayAttendance: null })` (`08:16:00` WIB, Senin)  
   Expected: `ok: true`, `status: 'LATE'`, `lateMinutes: 16`.
4. **Clock In `09:05:30` WIB -> `LATE`, `lateMinutes: 65`:**  
   Input: `evaluateClockIn({ now: new Date('2026-11-30T02:05:30.000Z'), existingTodayAttendance: null })` (`09:05:30` WIB, Senin)  
   Expected: `ok: true`, `status: 'LATE'`, `lateMinutes: 65`.
5. **Double Clock In di Hari yang Sama -> Reject:**  
   Input: `evaluateClockIn({ now: new Date('2026-11-30T02:00:00.000Z'), existingTodayAttendance: { id: 'att-1', workDate: '2026-11-30', clockIn: new Date('2026-11-30T00:55:00.000Z'), clockOut: null } })`  
   Expected: `ok: false`, `code: 'ALREADY_CLOCKED_IN'`, `statusCode: 409`.
6. **Clock In Hari Sabtu -> Reject:**  
   Input: `evaluateClockIn({ now: new Date('2026-12-05T01:00:00.000Z'), existingTodayAttendance: null })` (Sabtu 5 Des 2026 `08:00:00` WIB)  
   Expected: `ok: false`, `code: 'WEEKEND_REJECTED'`, `statusCode: 400`.
7. **Clock In Saat Sedang `APPROVED` Leave pada Tanggal Tersebut -> Reject:**  
   Input: `evaluateClockIn({ now: new Date('2026-11-30T01:00:00.000Z'), existingTodayAttendance: null, approvedLeaves: [{ startDate: '2026-11-30', endDate: '2026-12-01' }] })`  
   Expected: `ok: false`, `code: 'ON_APPROVED_LEAVE'`, `statusCode: 409`.
8. **Clock Out Tanpa Clock In -> Reject:**  
   Input: `evaluateClockOut({ now: new Date('2026-11-30T10:00:00.000Z'), existingTodayAttendance: null })`  
   Expected: `ok: false`, `code: 'NOT_CLOCKED_IN'`, `statusCode: 400`.
9. **Clock In `08:02`, Clock Out `17:10` -> `workMinutes: 548`:**  
   Input: `evaluateClockOut({ now: new Date('2026-11-30T10:10:00.000Z'), existingTodayAttendance: { id: 'att-1', workDate: '2026-11-30', clockIn: new Date('2026-11-30T01:02:00.000Z'), clockOut: null } })`  
   Expected: `ok: true`, `workMinutes: 548`.
10. **Hitung Hari Kerja Jum 4 Des s.d. Sel 8 Des 2026 -> `workingDays: 3`:**  
    Input: `countWorkingDays('2026-12-04', '2026-12-08')`  
    Expected: `3` (Sabtu 5 Des & Minggu 6 Des dilewati).
11. **Pengajuan Sab 5 Des s.d. Min 6 Des 2026 -> Reject (`workingDays: 0`):**  
    Input: `countWorkingDays('2026-12-05', '2026-12-06') === 0` dan `validateLeaveRequest` untuk `'2026-12-05'` s.d. `'2026-12-06'` (`todayWib: '2026-12-01'`)  
    Expected: `ok: false`, `code: 'ZERO_WORKING_DAYS'`, `statusCode: 400`.
12. **`APPROVED` 9 Hari + Ajukan 4 Hari -> Reject, `remaining: 3`:**  
    Input: `calculateLeaveBalance(12, 2026, [{ status: 'APPROVED', workingDays: 9, deductsBalance: true, year: 2026 }])` menghasilkan `remaining: 3, available: 3`; lalu `validateLeaveRequest` mengajukan 4 hari kerja (`2026-12-07` s.d. `2026-12-10`, `todayWib: '2026-12-01'`).  
    Expected: `ok: false`, `code: 'INSUFFICIENT_BALANCE'`, `statusCode: 400`, `error: 'Saldo cuti tidak cukup: tersisa 3 hari, diajukan 4 hari.'`.
13. **`APPROVED` 9 Hari + Ajukan 3 Hari -> Terima `PENDING`, `available: 0`, `remaining: 3`:**  
    Input: `validateLeaveRequest` dengan existing `APPROVED` 9 hari, mengajukan 3 hari kerja (`2026-12-07` s.d. `2026-12-09`, `todayWib: '2026-12-01'`).  
    Expected: `ok: true`, `workingDays: 3`, `projectedBalance: { year: 2026, quota: 12, used: 9, pending: 3, remaining: 3, available: 0 }`.
14. **`APPROVED` 7-9 Des + Ajukan 9-11 Des -> Reject Overlap:**  
    Input: `validateLeaveRequest` dengan `existingIntervals: [{ startDate: '2026-12-07', endDate: '2026-12-09', status: 'APPROVED' }]`, pengajuan baru `'2026-12-09'` s.d. `'2026-12-11'` (`todayWib: '2026-12-01'`).  
    Expected: `ok: false`, `code: 'DATE_OVERLAP'`, `statusCode: 409`.
15. **`REJECTED` 7-9 Des + Ajukan 9-11 Des -> Terima:**  
    Input: `validateLeaveRequest` dengan `existingIntervals: [{ startDate: '2026-12-07', endDate: '2026-12-09', status: 'REJECTED' }]`, pengajuan baru `'2026-12-09'` s.d. `'2026-12-11'` (`todayWib: '2026-12-01'`).  
    Expected: `ok: true`, `workingDays: 3`.
16. **Cuti Sakit (`SICK`) 2 Hari Saat Saldo Tahunan 0 -> Terima:**  
    Input: `validateLeaveRequest` dengan existing `APPROVED` 12 hari (`available: 0`), `deductsBalance: false`, tanggal `'2026-12-07'` s.d. `'2026-12-08'` (`todayWib: '2026-12-01'`).  
    Expected: `ok: true`, `workingDays: 2`.
17. **Pengajuan `2026-12-28` s.d. `2027-01-02` -> Reject Lintas Tahun:**  
    Input: `validateLeaveRequest` dengan `startDate: '2026-12-28'`, `endDate: '2027-01-02'`, `todayWib: '2026-12-01'`.  
    Expected: `ok: false`, `code: 'CROSS_YEAR'`, `statusCode: 400`.
18. **Approve Pengajuan yang Sudah `APPROVED` atau `REJECTED` -> Reject:**  
    Input: `validateLeaveReviewTransition('APPROVED', 'APPROVED')` dan `validateLeaveReviewTransition('REJECTED', 'APPROVED')`.  
    Expected: keduanya mengembalikan `{ ok: false, code: 'INVALID_STATUS_TRANSITION', ... }`.
19. **Rekap Des 2026: 23 Hari Kerja, 19 Hadir, 3 Cuti -> `tanpaKeterangan: 1`:**  
    Input: `calculateMonthlyRecap` untuk `month: '2026-12'`, `todayWibStr: '2026-12-31'` (23 hari kerja), 1 karyawan (`joinDate: '2024-01-01'`) dengan 19 catatan absensi hari kerja dan 3 hari kerja cuti `APPROVED`.  
    Expected: `result.workingDays === 23`, row karyawan memiliki `{ workingDays: 23, hadir: 19, cuti: 3, tanpaKeterangan: 1 }`.

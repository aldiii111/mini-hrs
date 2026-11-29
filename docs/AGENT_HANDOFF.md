# DigiDreams Mini-HRIS: Agent Handoff & Context Summary

Read this file first when starting a new session or switching agents. It summarizes the project architecture, session history, invariants, gotchas, and verification workflow so you can act immediately without re-exploring the codebase.

---

## 1. Project Snapshot & Current Baseline

- **Project:** DigiDreams Mini-HRIS (`/home/aldi/workspace/apps/mini-hrs`)
- **Git Baseline:** Commit `4a52708` (`main`)
- **Stack:** Next.js `16.4.6` (`cacheComponents: true`, `partialPrefetching: true`, Turbopack), React `19.3.0`, TypeScript `5` (`strict: true`), Tailwind CSS `4.3.3`, `shadcn/ui` (`base-nova` via `@base-ui/react` + `class-variance-authority`), Prisma `6.19.3`, PostgreSQL `16-alpine` (Docker service `mini-hris-postgres` on port `5432`), Vitest `5.1.2`, `pnpm@12.18.0`.
- **Timezone & Auth Model:** Fixed `Asia/Jakarta` (WIB). No authentication; active employee/admin context switches via `UserSwitcher` (`EMP-001`..`EMP-005` = `EMPLOYEE`, `EMP-006` = `ADMIN` HR).
- **Live Dev Log:** `.next/dev/logs/next-development.log` (JSONL logs from `Server` and `Browser` when `next dev` runs).

---

## 2. Session Work Recap (Chronological)

1. **Core + Bonus Build (Swarm Phases 1-5):**
   - Created `PLAN.md` (schema, 12+ API contracts, shared TS signatures, 19 scenarios).
   - Configured `docker-compose.yml` (`postgres:16-alpine`, healthcheck `pg_isready`, DB `mini_hris`, user `hris_user`), `.env`/`.env.example`, Prisma schema & migrations (`init` + `add_holidays`), and idempotent `prisma/seed.ts` (4 departments, 6 employees, 2 leave types, 5 past weekday attendances for `EMP-001`/`EMP-002`, 1 `PENDING` leave `LV-2026-001`, 1 holiday `2026-12-25` Hari Raya Natal).
   - Implemented pure business logic in `lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, `lib/recap.ts` (23/23 Vitest unit tests in `lib/__tests__/hris.test.ts`), all API routes, Dashboard (`/`), HR Admin (`/admin`), and CSV export (`format=csv`).
2. **Official DigiDreams Brand Alignment (`https://digidreams.id/`):**
   - Installed offline local brand assets: `app/icon.png`, `public/brand/digidreams-icon.png`, `public/brand/digidreams-logo.png`, and `app/fonts/plus-jakarta-sans.woff2` (`next/font/local`).
   - Aligned the single accent color to official DigiDreams Blue `#1664FE` and added `components/footer.tsx`.
3. **shadcn/ui Upgrade & One-Feature-Per-Folder Refactor:**
   - Upgraded `components/ui/` to genuine `@base-ui/react` + `cva` primitives (`button`, `badge`, `card`, `dialog`, `modal`, `tabs`, `dropdown-menu`, `table`, `alert`, `label`, `separator`, `scroll-area`, `input`, `select`, `textarea`, `skeleton`, `empty-state`) and upgraded `components/user-switcher.tsx` to `DropdownMenu`.
   - Refactored `features/attendance/`, `features/leave/`, and `features/admin/` into strict modular folders: `components/`, `hooks/`, `lib/`, `action/`, `type.tsx`, and `index.ts`.
   - Integrated OKLCH theme tokens, `[data-slot="scroll-area-viewport"]` smooth touch/GPU scroll rules, and `@media print` rules in `app/globals.css`.
4. **Two-Stage UI Polish & Anti-Slop Audit (`@apple-designer` + `@antislop-validator`):**
   - Applied `apple-design` fluidity (pointer-down press feedback, critically damped `cubic-bezier(0.22, 1, 0.36, 1)` transitions, anchored `transform-origin`, optical sizing, skip link `#main-content`, strict `h1 -> h2 -> h3` hierarchy).
   - Audited with `antislop`, `antislop-ui`, `antislop-code`, `antislop-human`, and `contrast-check.py` (33/33 color pairs verified >= `4.5:1` text / >= `3.0:1` UI borders; full report in `anti-slop/audit-001-2026-11-29.md`).
5. **Log Triage & Runtime Bug Fixes (`@log-debugger`, `@backend-fixer`, `@ui-fixer`):**
   - Fixed `TypeError: Cannot read properties of undefined (reading 'findMany')` on `/api/holidays`, `POST /api/leave`, and `/api/admin/recap` caused by stale `PrismaClient` instances in long-running `next dev` workers: added stale-singleton detection and `findHolidays` (`$queryRaw` fallback) in `lib/prisma.ts`.
   - Added `try/catch` JSON 500 handling in `app/api/admin/recap/route.ts` and safe `.json().catch(() => ({}))` parsing in `components/user-context.tsx`, `features/*/action/*`, and `features/*/hooks/*`.

---

## 3. Repository Map & Disclosed References

Consult detailed source-of-truth files on demand rather than duplicating them:
- **Specs & Contracts:** `PLAN.md` (API contracts, 19 scenarios), `README.md` (setup & assumptions), `prisma/schema.prisma`, `prisma/seed.ts`.
- **UI Audit Baseline:** `anti-slop/audit-001-2026-11-29.md` (dials `ENERGY 1 / RHYTHM 2 / MOTION 1`, R-31 justifications, contrast table).
- **Pure Domain Core (Zero Prisma Imports):** `lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, `lib/recap.ts`, `lib/__tests__/hris.test.ts`.
- **App Routes & APIs:**
  - Pages: `app/layout.tsx`, `app/globals.css`, `app/page.tsx` (`/`), `app/admin/page.tsx` (`/admin`).
  - APIs: `app/api/employees/route.ts`, `app/api/departments/route.ts`, `app/api/holidays/route.ts`, `app/api/leave-types/route.ts`, `app/api/attendance/route.ts`, `app/api/attendance/clock-in/route.ts`, `app/api/attendance/clock-out/route.ts`, `app/api/leave/route.ts`, `app/api/leave/balance/route.ts`, `app/api/leave/[id]/approve/route.ts`, `app/api/leave/[id]/reject/route.ts`, `app/api/admin/recap/route.ts`.
- **Shared UI & Context:** `components/ui/*` (barrel `components/ui/index.ts`), `components/header.tsx`, `components/footer.tsx`, `components/user-switcher.tsx`, `components/user-context.tsx`, `components/toast-provider.tsx`.

### Hard Architectural Rules
1. **One Feature Per Folder:** Keep all feature code inside `features/<feature>/` using `components/`, `hooks/`, `lib/`, `action/`, `type.tsx`, and `index.ts`.
2. **Pure Testable Logic:** Keep `lib/time.ts`, `lib/attendance.ts`, `lib/leave.ts`, and `lib/recap.ts` free of `@prisma/client` or `lib/prisma` imports so Vitest runs without a database.
3. **Client/Server Boundary:** `features/admin/action/leave-review.ts` imports `@/lib/prisma`; import it only from server API routes (`approve/route.ts`, `reject/route.ts`), never from `'use client'` modules or `features/admin/index.ts`.

---

## 4. Business Rules & Invariants

- **Attendance (WIB):** Work starts `08:00:00` WIB. Clock In `< 08:16:00` WIB is `ON_TIME` (`lateMinutes = 0`); `>= 08:16:00` is `LATE` with `Math.floor((secondsSinceMidnight - 28800) / 60)`. Reject Saturday/Sunday (`WEEKEND_REJECTED`), `APPROVED` leave dates (`ON_APPROVED_LEAVE`), and duplicate Clock In (`ALREADY_CLOCKED_IN`). Clock Out requires existing Clock In without prior Clock Out and sets `workMinutes = Math.floor((clockOut - clockIn) / 60000)`.
- **Leave:** Enforce `startDate <= endDate`, `startDate >= todayWib`, same calendar year, Mon-Fri minus `Holiday` (`workingDays > 0`). Overlap blocks against `PENDING` and `APPROVED` (inclusive); `REJECTED` never blocks. `remaining = quota - used`; `available = quota - used - pending`. When `deductsBalance` is true, reject `workingDays > available` with `"Saldo cuti tidak cukup: tersisa X hari, diajukan Y hari."`. Format request numbers sequentially as `LV-YYYY-NNN`.
- **Admin & Recap:** Only `PENDING` requests transition to `APPROVED` or `REJECTED`, exclusively by `ADMIN` role. Approval re-validates balance inside `prisma.$transaction`. Monthly recap computes effective working days (capped at `todayWib` for current month) and preserves `hadir + cuti + tanpaKeterangan === row.workingDays`. Export CSV via `GET /api/admin/recap?month=YYYY-MM&format=csv`.

---

## 5. Critical Gotchas (Preserve These)

1. **Next.js 16 `cacheComponents: true`:** Never use `export const dynamic = 'force-dynamic'`. Call `await connection()` from `'next/server'` at the top of DB-backed `GET` handlers, always `await context.params` in `[id]` routes, and wrap client context consumers in `<Suspense>`.
2. **Prisma 6 `Holiday` Queries:** Always query holidays via `findHolidays()` from `lib/prisma.ts` so long-lived `next dev` workers with stale module caches fall back cleanly to `$queryRaw`.
3. **Offline-Safe Fonts & Brand Assets:** Keep `Plus Jakarta Sans` (`next/font/local`) and DigiDreams PNGs local; never switch back to remote `next/font/google`.
4. **Contrast & Accessibility Locks:** Keep interactive control borders at `#86868B` (`>= 3.0:1`), accent text/icons over `#EEF4FF`/`#F5F5F7` at `#0F56E5` or `#0C47BD` (`>= 4.5:1`), `role="status"` + `.sr-only` on all skeleton states, visible `:focus-visible`, and zero em-dash (`—`) characters in UI copy.

---

## 6. UI/UX Standards & Required Skills

- Prioritize `shadcn/ui` primitives in `components/ui/` (`@base-ui/react` + `cva`).
- For every UI/workflow change: apply `.agents/skills/apple-design/SKILL.md` first, then validate with `/antislop`, `/antislop-ui`, `/antislop-code`, and `/antislop-human` (including `python3 /home/aldi/.gemini/config/skills/antislop-human/contrast-check.py`).

---

## 7. Verification Commands & Upcoming Roadmap

Run inside workspace:
```bash
docker compose ps                  # confirm mini-hris-postgres is healthy
npx tsc --noEmit                   # typecheck
npm run lint                       # eslint
npm run test                       # vitest run (23/23 scenarios + holiday)
npm run build                      # next build (15/15 routes)
```
For runtime troubleshooting, check `.next/dev/logs/next-development.log` and `docker compose logs --tail=80 postgres`.

**Next User Milestones:**
1. Fix any remaining feature or functional bugs identified from manual testing against logs.
2. Perform a large-scale UI and user workflow refactor while preserving pure domain tests and architectural boundaries above.

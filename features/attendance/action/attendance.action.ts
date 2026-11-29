import type {
  AttendanceApiResponse,
  AttendanceMutationResponse,
  ClockActionType,
} from '../type';

export class AttendanceUnauthorizedError extends Error {
  readonly status = 401;

  constructor(message = 'Sesi Anda telah berakhir. Silakan login kembali.') {
    super(message);
    this.name = 'AttendanceUnauthorizedError';
  }
}

export async function fetchAttendance(
  employeeId: string,
  days = 14,
  signal?: AbortSignal
): Promise<AttendanceApiResponse> {
  const res = await fetch(
    `/api/attendance?employeeId=${encodeURIComponent(employeeId)}&days=${days}`,
    {
      signal,
      cache: 'no-store',
      credentials: 'same-origin',
    }
  );
  const data = (await res.json().catch(() => ({}))) as Partial<
    AttendanceApiResponse & { error?: string }
  >;

  if (res.status === 401) {
    throw new AttendanceUnauthorizedError(
      data.error || 'Sesi Anda telah berakhir. Silakan login kembali.'
    );
  }

  if (!res.ok) {
    throw new Error(data.error || 'Gagal memuat data absensi.');
  }

  return {
    today: data.today ?? null,
    history: Array.isArray(data.history) ? data.history : [],
  };
}

export async function submitClockAction(
  action: ClockActionType,
  employeeId: string
): Promise<AttendanceMutationResponse & { ok: boolean }> {
  const res = await fetch(`/api/attendance/${action}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employeeId }),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<AttendanceMutationResponse>;
  if (res.status === 401) {
    return {
      ok: false,
      unauthorized: true,
      error: data.error || 'Sesi Anda telah berakhir. Silakan login kembali.',
    };
  }

  return {
    ok: res.ok && Boolean(data.attendance),
    attendance: data.attendance,
    error: data.error ?? (!res.ok ? 'Gagal memproses absensi.' : undefined),
  };
}

export function clockInAttendance(employeeId: string) {
  return submitClockAction('clock-in', employeeId);
}

export function clockOutAttendance(employeeId: string) {
  return submitClockAction('clock-out', employeeId);
}

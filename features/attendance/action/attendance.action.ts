import type {
  AttendanceApiResponse,
  AttendanceMutationResponse,
  ClockActionType,
} from '../type';

export async function fetchAttendance(
  employeeId: string,
  days = 14,
  signal?: AbortSignal
): Promise<AttendanceApiResponse> {
  const res = await fetch(
    `/api/attendance?employeeId=${encodeURIComponent(employeeId)}&days=${days}`,
    { signal }
  );
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'Gagal memuat data absensi.');
  }

  return (await res.json()) as AttendanceApiResponse;
}

export async function submitClockAction(
  action: ClockActionType,
  employeeId: string
): Promise<AttendanceMutationResponse & { ok: boolean }> {
  const res = await fetch(`/api/attendance/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employeeId }),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<AttendanceMutationResponse>;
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

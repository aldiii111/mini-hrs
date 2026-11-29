import type {
  HolidayDTO,
  LeaveBalanceDTO,
  LeaveRequestDTO,
  LeaveTypeDTO,
  SubmitLeavePayload,
} from '../type';

export interface LeaveBundleResponse {
  balance: LeaveBalanceDTO;
  requests: LeaveRequestDTO[];
  leaveTypes: LeaveTypeDTO[];
  holidays: HolidayDTO[];
}

export async function fetchLeaveTypes(
  signal?: AbortSignal
): Promise<LeaveTypeDTO[]> {
  const res = await fetch('/api/leave-types', { signal });
  const data = (await res.json().catch(() => ({}))) as {
    leaveTypes?: LeaveTypeDTO[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memuat jenis cuti.');
  }
  return Array.isArray(data.leaveTypes) ? data.leaveTypes : [];
}

export async function fetchLeaveBalance(
  employeeId: string,
  signal?: AbortSignal
): Promise<LeaveBalanceDTO> {
  const res = await fetch(
    `/api/leave/balance?employeeId=${encodeURIComponent(employeeId)}`,
    { signal }
  );
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || 'Gagal memuat saldo cuti.');
  }
  return (await res.json()) as LeaveBalanceDTO;
}

export async function fetchLeaveRequests(
  employeeId: string,
  signal?: AbortSignal
): Promise<LeaveRequestDTO[]> {
  const res = await fetch(
    `/api/leave?employeeId=${encodeURIComponent(employeeId)}`,
    { signal }
  );
  const data = (await res.json().catch(() => ({}))) as {
    requests?: LeaveRequestDTO[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memuat daftar pengajuan cuti.');
  }
  return Array.isArray(data.requests) ? data.requests : [];
}

export async function fetchHolidays(
  signal?: AbortSignal
): Promise<HolidayDTO[]> {
  const res = await fetch('/api/holidays', { signal });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => ({}))) as {
    holidays?: HolidayDTO[];
  };
  return Array.isArray(data.holidays) ? data.holidays : [];
}

export async function fetchEmployeeLeaveBundle(
  employeeId: string,
  signal?: AbortSignal
): Promise<LeaveBundleResponse> {
  const [balance, requests, leaveTypes, holidays] = await Promise.all([
    fetchLeaveBalance(employeeId, signal),
    fetchLeaveRequests(employeeId, signal),
    fetchLeaveTypes(signal),
    fetchHolidays(signal),
  ]);
  return { balance, requests, leaveTypes, holidays };
}

export async function createLeaveRequest(payload: SubmitLeavePayload): Promise<
  | { ok: true; request: LeaveRequestDTO; balance: LeaveBalanceDTO }
  | { ok: false; error: string }
> {
  const response = await fetch('/api/leave', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    request?: LeaveRequestDTO;
    balance?: LeaveBalanceDTO;
    error?: string;
  };

  if (!response.ok || !data.request || !data.balance) {
    return {
      ok: false,
      error: data.error ?? 'Gagal mengirim pengajuan cuti.',
    };
  }

  return {
    ok: true,
    request: data.request,
    balance: data.balance,
  };
}

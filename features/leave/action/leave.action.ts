import type {
  HolidayDTO,
  LeaveBalanceDTO,
  LeaveRequestDTO,
  LeaveTypeDTO,
  SubmitLeavePayload,
} from '../type';

export class LeaveUnauthorizedError extends Error {
  readonly status = 401;

  constructor(message = 'Sesi Anda telah berakhir. Silakan login kembali.') {
    super(message);
    this.name = 'LeaveUnauthorizedError';
  }
}

export interface LeaveBundleResponse {
  balance: LeaveBalanceDTO;
  requests: LeaveRequestDTO[];
  leaveTypes: LeaveTypeDTO[];
  holidays: HolidayDTO[];
}

export async function fetchLeaveTypes(
  signal?: AbortSignal
): Promise<LeaveTypeDTO[]> {
  const res = await fetch('/api/leave-types', {
    signal,
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const data = (await res.json().catch(() => ({}))) as {
    leaveTypes?: LeaveTypeDTO[];
    error?: string;
  };
  if (res.status === 401) {
    throw new LeaveUnauthorizedError(
      data.error || 'Sesi Anda telah berakhir. Silakan login kembali.'
    );
  }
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
    {
      signal,
      cache: 'no-store',
      credentials: 'same-origin',
    }
  );
  const data = (await res.json().catch(() => ({}))) as Partial<
    LeaveBalanceDTO & { error?: string }
  >;
  if (res.status === 401) {
    throw new LeaveUnauthorizedError(
      data.error || 'Sesi Anda telah berakhir. Silakan login kembali.'
    );
  }
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memuat saldo cuti.');
  }
  return data as LeaveBalanceDTO;
}

export async function fetchLeaveRequests(
  employeeId: string,
  signal?: AbortSignal
): Promise<LeaveRequestDTO[]> {
  const res = await fetch(
    `/api/leave?employeeId=${encodeURIComponent(employeeId)}`,
    {
      signal,
      cache: 'no-store',
      credentials: 'same-origin',
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    requests?: LeaveRequestDTO[];
    error?: string;
  };
  if (res.status === 401) {
    throw new LeaveUnauthorizedError(
      data.error || 'Sesi Anda telah berakhir. Silakan login kembali.'
    );
  }
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memuat daftar pengajuan cuti.');
  }
  return Array.isArray(data.requests) ? data.requests : [];
}

export async function fetchHolidays(
  signal?: AbortSignal
): Promise<HolidayDTO[]> {
  const res = await fetch('/api/holidays', {
    signal,
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const data = (await res.json().catch(() => ({}))) as {
    holidays?: HolidayDTO[];
    error?: string;
  };
  if (res.status === 401) {
    throw new LeaveUnauthorizedError(
      data.error || 'Sesi Anda telah berakhir. Silakan login kembali.'
    );
  }
  if (!res.ok) return [];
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
  | { ok: false; error: string; unauthorized?: boolean }
> {
  const response = await fetch('/api/leave', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    request?: LeaveRequestDTO;
    balance?: LeaveBalanceDTO;
    error?: string;
  };

  if (response.status === 401) {
    return {
      ok: false,
      unauthorized: true,
      error: data.error ?? 'Sesi Anda telah berakhir. Silakan login kembali.',
    };
  }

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

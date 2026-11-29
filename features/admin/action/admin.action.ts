import type {
  AdminLeaveRequestDTO,
  DepartmentDTO,
  MonthlyRecapResponse,
} from '../type';

export async function fetchAllLeaveRequests(): Promise<AdminLeaveRequestDTO[]> {
  const response = await fetch('/api/leave', { cache: 'no-store' });
  const data = (await response.json().catch(() => ({}))) as {
    requests?: AdminLeaveRequestDTO[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(
      data.error ?? 'Gagal memuat daftar pengajuan cuti karyawan.'
    );
  }
  return data.requests ?? [];
}

export async function fetchDepartments(): Promise<DepartmentDTO[]> {
  const response = await fetch('/api/departments', { cache: 'no-store' });
  if (!response.ok) return [];
  const data = (await response.json().catch(() => ({}))) as {
    departments?: DepartmentDTO[];
  };
  return data.departments ?? [];
}

export async function reviewLeaveRequest(params: {
  leaveId: string;
  action: 'approve' | 'reject';
  reviewedById: string;
}): Promise<
  | { ok: true; request?: AdminLeaveRequestDTO }
  | { ok: false; status: number; error: string }
> {
  const endpoint = `/api/leave/${params.leaveId}/${params.action}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewedById: params.reviewedById }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    request?: AdminLeaveRequestDTO;
    error?: string;
  };

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error: data.error ?? 'Gagal memproses tinjauan pengajuan cuti.',
    };
  }

  return { ok: true, request: data.request };
}

export async function approveLeaveRequest(leaveId: string, reviewedById: string) {
  return reviewLeaveRequest({ leaveId, action: 'approve', reviewedById });
}

export async function rejectLeaveRequest(leaveId: string, reviewedById: string) {
  return reviewLeaveRequest({ leaveId, action: 'reject', reviewedById });
}

export async function fetchMonthlyRecap(
  month: string,
  departmentId?: string
): Promise<MonthlyRecapResponse> {
  const params = new URLSearchParams({ month });
  if (departmentId) {
    params.set('departmentId', departmentId);
  }

  const response = await fetch(`/api/admin/recap?${params.toString()}`, {
    cache: 'no-store',
  });
  const data = (await response.json().catch(() => ({}))) as Partial<MonthlyRecapResponse> & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error ?? 'Gagal memuat rekap bulanan.');
  }

  return {
    month: data.month ?? month,
    workingDays: data.workingDays ?? 0,
    rows: data.rows ?? [],
  };
}

export function buildRecapCsvUrl(month: string, departmentId?: string): string {
  const params = new URLSearchParams({ month, format: 'csv' });
  if (departmentId) {
    params.set('departmentId', departmentId);
  }
  return `/api/admin/recap?${params.toString()}`;
}

export async function downloadMonthlyRecapCsv(
  month: string,
  departmentId?: string
): Promise<void> {
  const response = await fetch(buildRecapCsvUrl(month, departmentId), {
    cache: 'no-store',
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(data.error ?? 'Gagal mengekspor CSV rekap bulanan.');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `rekap-absensi-${month}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

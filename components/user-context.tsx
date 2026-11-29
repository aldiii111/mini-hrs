'use client';

import * as React from 'react';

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

export interface UserContextValue {
  employees: EmployeeDTO[];
  activeEmployee: EmployeeDTO | null;
  adminEmployee: EmployeeDTO | null;
  setActiveEmployeeId: (employeeId: string) => void;
  isLoading: boolean;
  error: string | null;
  refreshEmployees: () => Promise<void>;
}

const STORAGE_KEY = 'mini-hrs-active-employee-id';

const UserContext = React.createContext<UserContextValue | null>(null);

function readStoredEmployeeId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredEmployeeId(employeeId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, employeeId);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [employees, setEmployees] = React.useState<EmployeeDTO[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const applyEmployeesResult = React.useCallback((list: EmployeeDTO[]) => {
    setEmployees(list);
    setSelectedId((prev) => {
      const candidateId = prev ?? readStoredEmployeeId();
      if (candidateId && list.some((emp) => emp.id === candidateId)) {
        return candidateId;
      }
      const defaultEmployee =
        list.find((emp) => emp.employeeCode === 'EMP-001') ?? list[0] ?? null;
      if (defaultEmployee) {
        writeStoredEmployeeId(defaultEmployee.id);
        return defaultEmployee.id;
      }
      return null;
    });
  }, []);

  const fetchEmployeesList = React.useCallback(async (): Promise<EmployeeDTO[]> => {
    const response = await fetch('/api/employees', {
      cache: 'no-store',
    });
    const data = (await response.json().catch(() => ({}))) as {
      employees?: EmployeeDTO[];
      error?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || 'Gagal memuat data karyawan.');
    }

    return Array.isArray(data.employees) ? data.employees : [];
  }, []);

  const refreshEmployees = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchEmployeesList();
      applyEmployeesResult(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data karyawan.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchEmployeesList, applyEmployeesResult]);

  React.useEffect(() => {
    let active = true;

    fetchEmployeesList()
      .then((list) => {
        if (!active) return;
        applyEmployeesResult(list);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Gagal memuat data karyawan.'
        );
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchEmployeesList, applyEmployeesResult]);

  const setActiveEmployeeId = React.useCallback((employeeId: string) => {
    setSelectedId(employeeId);
    writeStoredEmployeeId(employeeId);
  }, []);

  const activeEmployee = React.useMemo(() => {
    if (employees.length === 0) return null;
    if (selectedId) {
      const found = employees.find((emp) => emp.id === selectedId);
      if (found) return found;
    }
    return (
      employees.find((emp) => emp.employeeCode === 'EMP-001') ??
      employees[0] ??
      null
    );
  }, [employees, selectedId]);

  const adminEmployee = React.useMemo(() => {
    return employees.find((emp) => emp.role === 'ADMIN') ?? null;
  }, [employees]);

  const value = React.useMemo<UserContextValue>(
    () => ({
      employees,
      activeEmployee,
      adminEmployee,
      setActiveEmployeeId,
      isLoading,
      error,
      refreshEmployees,
    }),
    [
      employees,
      activeEmployee,
      adminEmployee,
      setActiveEmployeeId,
      isLoading,
      error,
      refreshEmployees,
    ]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useActiveEmployee(): UserContextValue {
  const ctx = React.useContext(UserContext);
  if (!ctx) {
    throw new Error(
      'useActiveEmployee harus digunakan di dalam UserProvider.'
    );
  }
  return ctx;
}

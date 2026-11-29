'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';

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
  /** @deprecated Kompatibilitas sementara sebelum komponen Tahap 2 bermigrasi ke useAuth(). */
  employees: AuthUserDTO[];
  /** @deprecated Kompatibilitas sementara sebelum komponen Tahap 2 bermigrasi ke useAuth(). */
  adminEmployee: AuthUserDTO | null;
  /** @deprecated Kompatibilitas sementara sebelum komponen Tahap 2 bermigrasi ke useAuth(). */
  setActiveEmployeeId: (employeeId: string) => void;
}

export type UserContextValue = AuthContextValue;

const PUBLIC_AUTH_PATHS = new Set(['/login', '/signup']);

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function UserProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = React.useRef(pathname);

  React.useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const [user, setUser] = React.useState<AuthUserDTO | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadSession = React.useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/me', {
        cache: 'no-store',
      });
      const data = (await response.json().catch(() => ({}))) as {
        user?: AuthUserDTO;
        error?: string;
      };

      if (response.status === 401) {
        setUser(null);
        if (PUBLIC_AUTH_PATHS.has(pathnameRef.current)) {
          setError(null);
        } else {
          setError(data.error || 'Sesi tidak valid atau belum login.');
        }
        return;
      }

      if (!response.ok || !data.user) {
        setUser(null);
        setError(data.error || 'Gagal memuat sesi pengguna.');
        return;
      }

      setUser(data.user);
      setError(null);
    } catch (err) {
      setUser(null);
      setError(
        err instanceof Error ? err.message : 'Gagal memuat sesi pengguna.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;

    const hydrate = async () => {
      setIsLoading(true);
      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });
        const data = (await response.json().catch(() => ({}))) as {
          user?: AuthUserDTO;
          error?: string;
        };

        if (!active) return;

        if (response.status === 401) {
          setUser(null);
          if (PUBLIC_AUTH_PATHS.has(pathnameRef.current)) {
            setError(null);
          } else {
            setError(data.error || 'Sesi tidak valid atau belum login.');
          }
          return;
        }

        if (!response.ok || !data.user) {
          setUser(null);
          setError(data.error || 'Gagal memuat sesi pengguna.');
          return;
        }

        setUser(data.user);
        setError(null);
      } catch (err) {
        if (!active) return;
        setUser(null);
        setError(
          err instanceof Error ? err.message : 'Gagal memuat sesi pengguna.'
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void hydrate();

    return () => {
      active = false;
    };
  }, []);

  const logout = React.useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
    } finally {
      setUser(null);
      setError(null);
      router.replace('/login');
      router.refresh();
    }
  }, [router]);

  const setActiveEmployeeId = React.useCallback<
    AuthContextValue['setActiveEmployeeId']
  >(() => {
    // Impersonasi lokal telah dihapus; sesi dikelola oleh cookie server.
  }, []);

  const employees = React.useMemo(() => (user ? [user] : []), [user]);
  const adminEmployee = React.useMemo(
    () => (user?.role === 'ADMIN' ? user : null),
    [user]
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      error,
      refreshSession: loadSession,
      logout,
      activeEmployee: user,
      refreshEmployees: loadSession,
      employees,
      adminEmployee,
      setActiveEmployeeId,
    }),
    [
      user,
      isLoading,
      error,
      loadSession,
      logout,
      employees,
      adminEmployee,
      setActiveEmployeeId,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam UserProvider.');
  }
  return ctx;
}

export function useActiveEmployee(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error(
      'useActiveEmployee harus digunakan di dalam UserProvider.'
    );
  }
  return ctx;
}

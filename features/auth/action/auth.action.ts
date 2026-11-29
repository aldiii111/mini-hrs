import type {
  AuthMutationResult,
  AuthUserDTO,
  DepartmentDTO,
  DepartmentsResult,
  LoginPayload,
  SignupPayload,
} from '../type';
import { normalizeEmail } from '../lib/auth.lib';

export async function loginWithCredentials(
  payload: LoginPayload
): Promise<AuthMutationResult> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalizeEmail(payload.email),
        password: payload.password,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      user?: AuthUserDTO;
      error?: string;
    };

    if (!res.ok || !data.user) {
      return {
        ok: false,
        error: data.error || 'Email atau password salah.',
      };
    }

    return { ok: true, user: data.user };
  } catch {
    return {
      ok: false,
      error: 'Tidak dapat terhubung ke server. Silakan coba lagi.',
    };
  }
}

export async function signupWithAccount(
  payload: SignupPayload
): Promise<AuthMutationResult> {
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: normalizeEmail(payload.email),
        departmentId: payload.departmentId.trim(),
        password: payload.password,
        confirmPassword: payload.confirmPassword,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      user?: AuthUserDTO;
      error?: string;
    };

    if (!res.ok || !data.user) {
      return {
        ok: false,
        error: data.error || 'Gagal mendaftarkan akun baru.',
      };
    }

    return { ok: true, user: data.user };
  } catch {
    return {
      ok: false,
      error: 'Tidak dapat terhubung ke server. Silakan coba lagi.',
    };
  }
}

export async function fetchDepartments(
  signal?: AbortSignal
): Promise<DepartmentsResult> {
  try {
    const res = await fetch('/api/departments', {
      cache: 'no-store',
      signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      departments?: DepartmentDTO[];
      error?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        departments: [],
        error: data.error || 'Gagal memuat daftar departemen.',
      };
    }

    return {
      ok: true,
      departments: Array.isArray(data.departments) ? data.departments : [],
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      ok: false,
      departments: [],
      error: 'Gagal memuat daftar departemen.',
    };
  }
}

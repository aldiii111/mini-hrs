import type {
  LoginFieldErrors,
  LoginPayload,
  SignupFieldErrors,
  SignupPayload,
} from '../type';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateLoginForm(payload: LoginPayload): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const email = normalizeEmail(payload.email);

  if (!email) {
    errors.email = 'Email wajib diisi.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Format email tidak valid.';
  }

  if (!payload.password) {
    errors.password = 'Password wajib diisi.';
  }

  return errors;
}

export function validateSignupForm(payload: SignupPayload): SignupFieldErrors {
  const errors: SignupFieldErrors = {};
  const name = payload.name.trim();
  const email = normalizeEmail(payload.email);

  if (name.length < 2) {
    errors.name = 'Nama lengkap minimal 2 karakter.';
  }

  if (!email) {
    errors.email = 'Email wajib diisi.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Format email tidak valid.';
  }

  if (!payload.departmentId.trim()) {
    errors.departmentId = 'Departemen wajib dipilih.';
  }

  if (payload.password.length < 8) {
    errors.password = 'Password minimal 8 karakter.';
  }

  if (!payload.confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password wajib diisi.';
  } else if (payload.password !== payload.confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password tidak cocok.';
  }

  return errors;
}

export function hasFieldErrors<T extends object>(errors: T): boolean {
  return Object.values(errors).some(Boolean);
}

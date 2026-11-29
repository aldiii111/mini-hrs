import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../auth';
import {
  signSessionToken,
  verifySessionToken,
} from '../session-token';

// Auth regression tests for fix/auth-login-signup.
// Login must NOT treat an empty passwordHash as a wrong password:
// the route returns 503 PASSWORD_NOT_SET for that case, and
// verifyPassword('anything', '') must stay false.
describe('auth - password', () => {
  it('verifyPassword returns false for empty hash', async () => {
    expect(await verifyPassword('Karyawan#2026', '')).toBe(false);
    expect(await verifyPassword('', '')).toBe(false);
  });

  it('hashPassword + verifyPassword roundtrip', async () => {
    const hash = await hashPassword('Karyawan#2026');
    expect(hash).not.toBe('Karyawan#2026');
    expect(await verifyPassword('Karyawan#2026', hash)).toBe(true);
    expect(await verifyPassword('Salah#2026', hash)).toBe(false);
  });
});

describe('auth - session token', () => {
  it('sign + verify roundtrip', async () => {
    const token = await signSessionToken({
      sub: 'emp-1',
      employeeCode: 'EMP-001',
      role: 'EMPLOYEE',
      name: 'Budi Santoso',
    });
    const payload = await verifySessionToken(token);
    expect(payload?.sub).toBe('emp-1');
    expect(payload?.employeeCode).toBe('EMP-001');
    expect(payload?.role).toBe('EMPLOYEE');
  });

  it('verify returns null for tampered token', async () => {
    const token = await signSessionToken({
      sub: 'emp-1',
      employeeCode: 'EMP-001',
      role: 'EMPLOYEE',
      name: 'Budi Santoso',
    });
    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it('verify returns null for expired token', async () => {
    const token = await signSessionToken(
      {
        sub: 'emp-1',
        employeeCode: 'EMP-001',
        role: 'EMPLOYEE',
        name: 'Budi Santoso',
      },
      -10
    );
    expect(await verifySessionToken(token)).toBeNull();
  });

  it('verify returns null for garbage', async () => {
    expect(await verifySessionToken('')).toBeNull();
    expect(await verifySessionToken('not-a-token')).toBeNull();
  });
});

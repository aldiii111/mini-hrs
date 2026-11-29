import type { AuthUserDTO, DepartmentDTO } from '@/components/user-context';

export type { AuthUserDTO, DepartmentDTO };

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  departmentId: string;
  password: string;
  confirmPassword: string;
}

export interface AuthMutationResult {
  ok: boolean;
  user?: AuthUserDTO;
  error?: string;
}

export interface DepartmentsResult {
  ok: boolean;
  departments: DepartmentDTO[];
  error?: string;
}

export interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export interface SignupFieldErrors {
  name?: string;
  email?: string;
  departmentId?: string;
  password?: string;
  confirmPassword?: string;
}

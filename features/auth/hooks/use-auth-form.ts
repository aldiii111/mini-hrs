'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/user-context';
import { useToast } from '@/components/toast-provider';
import {
  fetchDepartments,
  loginWithCredentials,
  signupWithAccount,
} from '../action/auth.action';
import {
  hasFieldErrors,
  validateLoginForm,
  validateSignupForm,
} from '../lib/auth.lib';
import type {
  DepartmentDTO,
  LoginFieldErrors,
  SignupFieldErrors,
} from '../type';

export function useLoginForm() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<LoginFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleEmailChange = React.useCallback((value: string) => {
    setEmail(value);
    setServerError(null);
    setFieldErrors((prev) =>
      prev.email ? { ...prev, email: undefined } : prev
    );
  }, []);

  const handlePasswordChange = React.useCallback((value: string) => {
    setPassword(value);
    setServerError(null);
    setFieldErrors((prev) =>
      prev.password ? { ...prev, password: undefined } : prev
    );
  }, []);

  const handleSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (isSubmitting) return;

      const errors = validateLoginForm({ email, password });
      if (hasFieldErrors(errors)) {
        setFieldErrors(errors);
        return;
      }

      setFieldErrors({});
      setServerError(null);
      setIsSubmitting(true);

      const result = await loginWithCredentials({ email, password });
      if (!result.ok) {
        setServerError(result.error || 'Email atau password salah.');
        setIsSubmitting(false);
        return;
      }

      await refreshSession();
      showToast({
        type: 'success',
        title: 'Berhasil masuk',
        description: `Selamat datang kembali, ${result.user?.name ?? 'Karyawan'}.`,
      });
      router.replace('/');
      router.refresh();
    },
    [email, password, isSubmitting, refreshSession, router, showToast]
  );

  return {
    email,
    password,
    fieldErrors,
    serverError,
    isSubmitting,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  };
}

export function useSignupForm() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [departmentId, setDepartmentId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');

  const [departments, setDepartments] = React.useState<DepartmentDTO[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = React.useState(true);
  const [departmentsError, setDepartmentsError] = React.useState<string | null>(
    null
  );

  const [fieldErrors, setFieldErrors] = React.useState<SignupFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();

    const hydrateDepartments = async () => {
      try {
        const result = await fetchDepartments(controller.signal);
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setDepartments([]);
          setDepartmentsError(
            result.error || 'Gagal memuat daftar departemen.'
          );
        } else {
          setDepartments(result.departments);
          setDepartmentsError(null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setDepartments([]);
        setDepartmentsError('Gagal memuat daftar departemen.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingDepartments(false);
        }
      }
    };

    void hydrateDepartments();

    return () => {
      controller.abort();
    };
  }, []);

  const reloadDepartments = React.useCallback(async () => {
    setIsLoadingDepartments(true);
    setDepartmentsError(null);

    const result = await fetchDepartments();
    if (!result.ok) {
      setDepartments([]);
      setDepartmentsError(result.error || 'Gagal memuat daftar departemen.');
    } else {
      setDepartments(result.departments);
      setDepartmentsError(null);
    }
    setIsLoadingDepartments(false);
  }, []);

  const clearFieldError = React.useCallback(
    (field: keyof SignupFieldErrors) => {
      setServerError(null);
      setFieldErrors((prev) =>
        prev[field] ? { ...prev, [field]: undefined } : prev
      );
    },
    []
  );

  const handleNameChange = React.useCallback(
    (value: string) => {
      setName(value);
      clearFieldError('name');
    },
    [clearFieldError]
  );

  const handleEmailChange = React.useCallback(
    (value: string) => {
      setEmail(value);
      clearFieldError('email');
    },
    [clearFieldError]
  );

  const handleDepartmentChange = React.useCallback(
    (value: string) => {
      setDepartmentId(value);
      clearFieldError('departmentId');
    },
    [clearFieldError]
  );

  const handlePasswordChange = React.useCallback(
    (value: string) => {
      setPassword(value);
      clearFieldError('password');
    },
    [clearFieldError]
  );

  const handleConfirmPasswordChange = React.useCallback(
    (value: string) => {
      setConfirmPassword(value);
      clearFieldError('confirmPassword');
    },
    [clearFieldError]
  );

  const handleSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (isSubmitting) return;

      const errors = validateSignupForm({
        name,
        email,
        departmentId,
        password,
        confirmPassword,
      });
      if (hasFieldErrors(errors)) {
        setFieldErrors(errors);
        return;
      }

      setFieldErrors({});
      setServerError(null);
      setIsSubmitting(true);

      const result = await signupWithAccount({
        name,
        email,
        departmentId,
        password,
        confirmPassword,
      });

      if (!result.ok) {
        setServerError(result.error || 'Gagal mendaftarkan akun baru.');
        setIsSubmitting(false);
        return;
      }

      await refreshSession();
      showToast({
        type: 'success',
        title: 'Pendaftaran berhasil',
        description: `Akun ${result.user?.employeeCode ?? ''} siap digunakan.`,
      });
      router.replace('/');
      router.refresh();
    },
    [
      name,
      email,
      departmentId,
      password,
      confirmPassword,
      isSubmitting,
      refreshSession,
      router,
      showToast,
    ]
  );

  return {
    name,
    email,
    departmentId,
    password,
    confirmPassword,
    departments,
    isLoadingDepartments,
    departmentsError,
    reloadDepartments,
    fieldErrors,
    serverError,
    isSubmitting,
    handleNameChange,
    handleEmailChange,
    handleDepartmentChange,
    handlePasswordChange,
    handleConfirmPasswordChange,
    handleSubmit,
  };
}

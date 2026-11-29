'use client';

import Link from 'next/link';
import { AlertCircle, RefreshCw, UserPlus } from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Skeleton,
} from '@/components/ui';
import { useSignupForm } from '../hooks/use-auth-form';

export function SignupForm() {
  const {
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
  } = useSignupForm();

  const departmentOptions = departments.map((dept) => ({
    value: dept.id,
    label: dept.name,
  }));

  const isSubmitDisabled =
    isSubmitting || isLoadingDepartments || departments.length === 0;

  return (
    <Card className="mx-auto w-full max-w-[440px]">
      <CardHeader className="mb-4">
        <CardTitle
          as="h1"
          className="text-2xl font-semibold tracking-[-0.025em] leading-[1.15]"
        >
          Daftar Akun Karyawan
        </CardTitle>
        <CardDescription>
          Lengkapi data berikut untuk membuat akun karyawan DigiDreams Mini-HRIS.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError ? (
            <Alert variant="destructive">
              <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              <AlertTitle>Pendaftaran gagal</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <Input
            label="Nama Lengkap"
            type="text"
            name="name"
            autoComplete="name"
            placeholder="Contoh: Budi Santoso"
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            error={fieldErrors.name}
            disabled={isSubmitting}
            minLength={2}
            required
          />

          <Input
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="nama@digidreams.id"
            value={email}
            onChange={(event) => handleEmailChange(event.target.value)}
            error={fieldErrors.email}
            disabled={isSubmitting}
            required
          />

          {isLoadingDepartments ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="Memuat daftar departemen"
              className="flex flex-col gap-1.5"
            >
              <span className="text-sm font-medium leading-none text-[#1D1D1F]">
                Departemen
              </span>
              <Skeleton className="h-11 w-full rounded-xl" />
              <span className="sr-only">Memuat daftar departemen...</span>
            </div>
          ) : departmentsError ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium leading-none text-[#1D1D1F]">
                Departemen
              </span>
              <Alert variant="destructive">
                <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                <AlertTitle>Gagal memuat departemen</AlertTitle>
                <AlertDescription>{departmentsError}</AlertDescription>
              </Alert>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={reloadDepartments}
                className="self-start"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Muat Ulang Departemen</span>
              </Button>
            </div>
          ) : departments.length === 0 ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium leading-none text-[#1D1D1F]">
                Departemen
              </span>
              <Alert variant="warning">
                <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                <AlertTitle>Departemen belum tersedia</AlertTitle>
                <AlertDescription>
                  Data departemen belum ditemukan. Muat ulang untuk mencoba lagi.
                </AlertDescription>
              </Alert>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={reloadDepartments}
                className="self-start"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Muat Ulang Departemen</span>
              </Button>
            </div>
          ) : (
            <Select
              label="Departemen"
              name="departmentId"
              placeholder="Pilih departemen"
              options={departmentOptions}
              value={departmentId}
              onChange={(event) => handleDepartmentChange(event.target.value)}
              error={fieldErrors.departmentId}
              disabled={isSubmitting}
              required
            />
          )}

          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            helperText="Gunakan minimal 8 karakter."
            value={password}
            onChange={(event) => handlePasswordChange(event.target.value)}
            error={fieldErrors.password}
            disabled={isSubmitting}
            minLength={8}
            required
          />

          <Input
            label="Konfirmasi Password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Ulangi password Anda"
            value={confirmPassword}
            onChange={(event) => handleConfirmPasswordChange(event.target.value)}
            error={fieldErrors.confirmPassword}
            disabled={isSubmitting}
            minLength={8}
            required
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={isSubmitting}
            disabled={isSubmitDisabled}
          >
            {!isSubmitting ? (
              <UserPlus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : null}
            <span>{isSubmitting ? 'Mendaftarkan...' : 'Daftar'}</span>
          </Button>
        </form>

        <div className="mt-6 border-t border-[#E5E5EA] pt-4 text-center text-sm text-[#6E6E73]">
          <span>Sudah punya akun? </span>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-lg px-1.5 font-medium text-[#0C47BD] touch-manipulation transition-[color,transform] duration-100 ease-out hover:text-[#1664FE] hover:underline active:scale-[0.97]"
          >
            Masuk di sini
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

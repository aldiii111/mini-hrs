'use client';

import Link from 'next/link';
import { AlertCircle, LogIn } from 'lucide-react';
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
} from '@/components/ui';
import { useLoginForm } from '../hooks/use-auth-form';

export function LoginForm() {
  const {
    email,
    password,
    fieldErrors,
    serverError,
    isSubmitting,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  } = useLoginForm();

  return (
    <Card className="mx-auto w-full max-w-[440px]">
      <CardHeader className="mb-4">
        <CardTitle
          as="h1"
          className="text-2xl font-semibold tracking-[-0.025em] leading-[1.15]"
        >
          Masuk ke Portal HRIS
        </CardTitle>
        <CardDescription>
          Masuk dengan email dan password akun DigiDreams Anda untuk mencatat absensi dan cuti.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError ? (
            <Alert variant="destructive">
              <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              <AlertTitle>Gagal masuk</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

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

          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Masukkan password Anda"
            value={password}
            onChange={(event) => handlePasswordChange(event.target.value)}
            error={fieldErrors.password}
            disabled={isSubmitting}
            required
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={isSubmitting}
          >
            {!isSubmitting ? (
              <LogIn className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : null}
            <span>{isSubmitting ? 'Memproses...' : 'Masuk'}</span>
          </Button>
        </form>

        <div className="mt-6 border-t border-[#E5E5EA] pt-4 text-center text-sm text-[#6E6E73]">
          <span>Belum punya akun karyawan? </span>
          <Link
            href="/signup"
            className="inline-flex min-h-11 items-center rounded-lg px-1.5 font-medium text-[#0C47BD] touch-manipulation transition-[color,transform] duration-100 ease-out hover:text-[#1664FE] hover:underline active:scale-[0.97]"
          >
            Daftar akun baru
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

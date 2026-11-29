'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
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
  Skeleton,
} from '@/components/ui';
import type { LeaveRequestDTO } from '../type';
import { MyLeaveList } from './MyLeaveList';

interface MyLeaveCardProps {
  requests: LeaveRequestDTO[];
  isLoading: boolean;
  error: string | null;
  hasLeaveTypes: boolean;
  onRetry: () => void;
  onRequestLeave: () => void;
}

export function MyLeaveCard({
  requests,
  isLoading,
  error,
  hasLeaveTypes,
  onRetry,
  onRequestLeave,
}: MyLeaveCardProps) {
  return (
    <Card aria-labelledby="my-leave-heading">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle id="my-leave-heading">Riwayat Pengajuan Cuti</CardTitle>
            <CardDescription>
              Daftar pengajuan cuti Anda beserta status tinjauan HR.
            </CardDescription>
          </div>
          {!isLoading && !error && requests.length > 0 ? (
            <span className="text-xs font-medium text-[#6E6E73] tabular-nums">
              {requests.length} pengajuan
            </span>
          ) : null}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div
            className="space-y-3"
            role="status"
            aria-busy="true"
            aria-label="Memuat riwayat pengajuan cuti"
          >
            <span className="sr-only">Memuat riwayat pengajuan cuti...</span>
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : error ? (
          <Alert
            variant="destructive"
            className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div>
                <AlertTitle>Gagal memuat pengajuan cuti</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              className="min-h-11 shrink-0"
            >
              <RefreshCw
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Coba Lagi</span>
            </Button>
          </Alert>
        ) : (
          <MyLeaveList
            requests={requests}
            hasLeaveTypes={hasLeaveTypes}
            onRequestLeave={onRequestLeave}
            showHeader={false}
          />
        )}
      </CardContent>
    </Card>
  );
}

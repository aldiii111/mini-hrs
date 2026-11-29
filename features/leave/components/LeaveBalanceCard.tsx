'use client';

import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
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
import type { LeaveBalanceDTO } from '../type';
import { LeaveBalanceGrid } from './LeaveBalanceGrid';

interface LeaveBalanceCardProps {
  balance: LeaveBalanceDTO | null;
  isLoading: boolean;
  error: string | null;
  hasLeaveTypes: boolean;
  onRetry: () => void;
  onRequestLeave: () => void;
}

export function LeaveBalanceCard({
  balance,
  isLoading,
  error,
  hasLeaveTypes,
  onRetry,
  onRequestLeave,
}: LeaveBalanceCardProps) {
  return (
    <Card aria-labelledby="leave-balance-heading">
      <CardHeader className="pb-4">
        <CardTitle id="leave-balance-heading">Saldo Cuti Tahunan</CardTitle>
        <CardDescription>
          {balance
            ? `Ringkasan hak cuti tahun ${balance.year}.`
            : 'Ringkasan kuota dan sisa hak cuti tahunan.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div
            className="space-y-4"
            role="status"
            aria-busy="true"
            aria-label="Memuat saldo cuti"
          >
            <span className="sr-only">Memuat saldo cuti...</span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ) : error ? (
          <Alert variant="destructive" className="space-y-3">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div>
                <AlertTitle>Gagal memuat saldo cuti</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              className="min-h-11 w-full"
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
          <>
            {balance ? <LeaveBalanceGrid balance={balance} columns="rail" /> : null}
            <Button
              type="button"
              variant="primary"
              onClick={onRequestLeave}
              disabled={!hasLeaveTypes}
              className="min-h-11 w-full"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Ajukan Cuti</span>
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

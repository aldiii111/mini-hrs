'use client';

import { Clock, LogIn, LogOut } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import type { AttendanceDTO, ClockActionType } from '../type';

interface ClockActionCardProps {
  employeeName: string;
  liveClockLabel: string;
  liveDateLabel: string;
  today: AttendanceDTO | null;
  isLoading: boolean;
  error: string | null;
  canClockIn: boolean;
  canClockOut: boolean;
  submittingAction: ClockActionType | null;
  onClockAction: (action: ClockActionType) => void;
}

export function ClockActionCard({
  employeeName,
  liveClockLabel,
  liveDateLabel,
  today,
  isLoading,
  error,
  canClockIn,
  canClockOut,
  submittingAction,
  onClockAction,
}: ClockActionCardProps) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle id="attendance-heading">Absensi Harian</CardTitle>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6E73]">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            WIB (Asia/Jakarta)
          </span>
        </div>
        <CardDescription className="tabular-nums">
          Jam kerja standar mulai pukul 08:00 WIB (toleransi s.d. 08:15).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-4 py-3.5 sm:min-w-[250px]">
            <p className="text-xs font-medium text-[#6E6E73]">Waktu Saat Ini</p>
            <p
              className="mt-1 text-3xl font-semibold leading-[1.1] tracking-[-0.025em] text-[#1D1D1F] tabular-nums [font-optical-sizing:auto]"
              aria-live="off"
            >
              {liveClockLabel}
            </p>
            <p className="mt-1 text-sm text-[#6E6E73] tabular-nums">
              {liveDateLabel}
            </p>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant={canClockIn ? 'primary' : 'secondary'}
              size="lg"
              className="min-h-11 w-full py-3"
              disabled={!canClockIn || submittingAction !== null}
              loading={submittingAction === 'clock-in'}
              onClick={() => onClockAction('clock-in')}
            >
              <LogIn className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Clock In
            </Button>
            <Button
              type="button"
              variant={canClockOut ? 'primary' : 'secondary'}
              size="lg"
              className="min-h-11 w-full py-3"
              disabled={!canClockOut || submittingAction !== null}
              loading={submittingAction === 'clock-out'}
              onClick={() => onClockAction('clock-out')}
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Clock Out
            </Button>
          </div>
        </div>

        {!isLoading && !error ? (
          <p className="text-xs text-[#6E6E73] tabular-nums">
            {today === null
              ? `${employeeName} belum melakukan clock in hari ini.`
              : today.clockOut === null
                ? `${employeeName} sudah clock in pukul ${today.clockInWib} WIB. Jangan lupa clock out saat selesai bekerja.`
                : `Absensi ${employeeName} hari ini telah selesai.`}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

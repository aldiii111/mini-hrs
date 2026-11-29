'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/toast-provider';
import {
  AttendanceUnauthorizedError,
  fetchAttendance,
  submitClockAction,
} from '../action/attendance.action';
import {
  formatWibClockWithSeconds,
  formatWorkDuration,
  wibDateDisplayFormatter,
} from '../lib/attendance.lib';
import type {
  AttendanceDTO,
  ClockActionType,
  LiveWibClockState,
} from '../type';

let currentClockMs: number | null = null;
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeWibClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (currentClockMs === null) {
    currentClockMs = Date.now();
  }
  if (clockTimer === null) {
    clockTimer = setInterval(() => {
      currentClockMs = Date.now();
      for (const cb of clockListeners) {
        cb();
      }
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getWibClockSnapshot(): number | null {
  if (typeof window === 'undefined') return null;
  if (currentClockMs === null) {
    currentClockMs = Date.now();
  }
  return currentClockMs;
}

function getWibClockServerSnapshot(): number | null {
  return null;
}

export function useWibLiveClock(): LiveWibClockState {
  const clockMs = useSyncExternalStore(
    subscribeWibClock,
    getWibClockSnapshot,
    getWibClockServerSnapshot
  );
  const now = clockMs !== null ? new Date(clockMs) : null;

  return {
    liveClockLabel: now
      ? `${formatWibClockWithSeconds(now)} WIB`
      : '--:--:-- WIB',
    liveDateLabel: now
      ? wibDateDisplayFormatter.format(now)
      : 'Memuat tanggal WIB...',
  };
}

export function useAttendance(employeeId: string) {
  const router = useRouter();
  const { showToast } = useToast();
  const unauthorizedHandledRef = useRef(false);

  const [today, setToday] = useState<AttendanceDTO | null>(null);
  const [history, setHistory] = useState<AttendanceDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] =
    useState<ClockActionType | null>(null);

  const handleUnauthorized = useCallback(
    (message: string) => {
      setError(message);
      if (!unauthorizedHandledRef.current) {
        unauthorizedHandledRef.current = true;
        showToast({
          type: 'error',
          title: 'Sesi Berakhir',
          description: message,
        });
        router.replace('/login');
        router.refresh();
      }
    },
    [router, showToast]
  );

  const loadAttendance = useCallback(async () => {
    if (!employeeId) return;
    setIsLoading(true);
    setError(null);

    try {
      const payload = await fetchAttendance(employeeId, 14);
      unauthorizedHandledRef.current = false;
      setToday(payload.today);
      setHistory(payload.history);
    } catch (err) {
      if (err instanceof AttendanceUnauthorizedError) {
        handleUnauthorized(err.message);
        return;
      }
      setError(
        err instanceof Error && !(err instanceof SyntaxError)
          ? err.message
          : 'Gagal memuat data absensi.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [employeeId, handleUnauthorized]);

  useEffect(() => {
    if (!employeeId) return;
    const controller = new AbortController();
    let cancelled = false;

    Promise.resolve()
      .then(() => {
        if (cancelled) return null;
        setIsLoading(true);
        setError(null);
        return fetchAttendance(employeeId, 14, controller.signal);
      })
      .then((payload) => {
        if (!payload || cancelled) return;
        unauthorizedHandledRef.current = false;
        setToday(payload.today);
        setHistory(payload.history);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (
          cancelled ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return;
        }
        if (err instanceof AttendanceUnauthorizedError) {
          handleUnauthorized(err.message);
          setIsLoading(false);
          return;
        }
        setError(
          err instanceof Error && !(err instanceof SyntaxError)
            ? err.message
            : 'Gagal memuat data absensi.'
        );
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [employeeId, handleUnauthorized]);

  const handleClockAction = useCallback(
    async (action: ClockActionType) => {
      if (!employeeId || submittingAction) return;
      setSubmittingAction(action);

      try {
        const result = await submitClockAction(action, employeeId);

        if (result.unauthorized) {
          handleUnauthorized(
            result.error ?? 'Sesi Anda telah berakhir. Silakan login kembali.'
          );
          return;
        }

        if (!result.ok || !result.attendance) {
          showToast({
            type: 'error',
            title:
              action === 'clock-in' ? 'Clock In Gagal' : 'Clock Out Gagal',
            description:
              result.error ?? 'Permintaan absensi tidak dapat diproses.',
          });
          return;
        }

        const updatedRecord = result.attendance;
        showToast({
          type: 'success',
          title:
            action === 'clock-in' ? 'Clock In Berhasil' : 'Clock Out Berhasil',
          description:
            action === 'clock-in'
              ? `Tercatat masuk pukul ${updatedRecord.clockInWib} WIB (${
                  updatedRecord.status === 'ON_TIME'
                    ? 'Tepat Waktu'
                    : `Terlambat ${updatedRecord.lateMinutes} menit`
                }).`
              : `Tercatat keluar pukul ${updatedRecord.clockOutWib ?? '-'} WIB (Durasi ${formatWorkDuration(
                  updatedRecord.workMinutes
                )}).`,
        });

        await loadAttendance();
      } catch {
        showToast({
          type: 'error',
          title: 'Koneksi Bermasalah',
          description: 'Tidak dapat terhubung ke server absensi.',
        });
      } finally {
        setSubmittingAction(null);
      }
    },
    [employeeId, handleUnauthorized, loadAttendance, showToast, submittingAction]
  );

  const canClockIn = !isLoading && !error && today === null;
  const canClockOut =
    !isLoading && !error && today !== null && today.clockOut === null;

  return {
    today,
    history,
    isLoading,
    error,
    submittingAction,
    canClockIn,
    canClockOut,
    loadAttendance,
    handleClockAction,
  };
}

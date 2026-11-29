'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchEmployeeLeaveBundle } from '../action/leave.action';
import type {
  HolidayDTO,
  LeaveBalanceDTO,
  LeaveRequestDTO,
  LeaveTypeDTO,
} from '../type';

interface LeaveHookState {
  loadedKey: string | null;
  balance: LeaveBalanceDTO | null;
  requests: LeaveRequestDTO[];
  leaveTypes: LeaveTypeDTO[];
  holidays: HolidayDTO[];
  error: string | null;
}

export function useLeave(employeeId: string, onBalanceChanged?: () => void) {
  const [reloadToken, setReloadToken] = useState(0);
  const [modalEmployeeId, setModalEmployeeId] = useState<string | null>(null);
  const [leaveState, setLeaveState] = useState<LeaveHookState>({
    loadedKey: null,
    balance: null,
    requests: [],
    leaveTypes: [],
    holidays: [],
    error: null,
  });

  const currentKey = `${employeeId}:${reloadToken}`;
  const isLoading = Boolean(employeeId) && leaveState.loadedKey !== currentKey;
  const isModalOpen = modalEmployeeId === employeeId;

  const retryLoad = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  const openModal = useCallback(() => {
    setModalEmployeeId(employeeId);
  }, [employeeId]);

  const closeModal = useCallback(() => {
    setModalEmployeeId(null);
  }, []);

  useEffect(() => {
    if (!employeeId) return;
    const controller = new AbortController();

    fetchEmployeeLeaveBundle(employeeId, controller.signal)
      .then((bundle) => {
        if (!controller.signal.aborted) {
          setLeaveState({
            loadedKey: currentKey,
            balance: bundle.balance,
            requests: bundle.requests,
            leaveTypes: bundle.leaveTypes,
            holidays: bundle.holidays,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error && !(err instanceof SyntaxError)
            ? err.message
            : 'Gagal memuat data cuti.';
        if (!controller.signal.aborted) {
          setLeaveState((prev) => ({
            ...prev,
            loadedKey: currentKey,
            error: message,
          }));
        }
      });

    return () => controller.abort();
  }, [employeeId, currentKey]);

  const handleRequestCreated = useCallback(
    (created: LeaveRequestDTO, nextBalance: LeaveBalanceDTO) => {
      setLeaveState((prev) => ({
        ...prev,
        requests: [created, ...prev.requests],
        balance: nextBalance,
      }));
      onBalanceChanged?.();
    },
    [onBalanceChanged]
  );

  return {
    balance: leaveState.balance,
    requests: leaveState.requests,
    leaveTypes: leaveState.leaveTypes,
    holidays: leaveState.holidays,
    error: leaveState.error,
    isLoading,
    isModalOpen,
    openModal,
    closeModal,
    retryLoad,
    handleRequestCreated,
  };
}

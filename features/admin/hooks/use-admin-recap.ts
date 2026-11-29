'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/toast-provider';
import {
  downloadMonthlyRecapCsv,
  fetchDepartments,
  fetchMonthlyRecap,
} from '../action/admin.action';
import { getCurrentWibMonth, MONTH_FORMAT_REGEX } from '../lib/admin.lib';
import type { DepartmentDTO, MonthlyRecapResponse } from '../type';

export function useAdminRecap() {
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentWibMonth);
  const [monthInputError, setMonthInputError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentDTO[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('');
  const [recap, setRecap] = useState<MonthlyRecapResponse | null>(null);
  const [recapLoading, setRecapLoading] = useState(false);
  const [recapError, setRecapError] = useState<string | null>(null);
  const [recapDirty, setRecapDirty] = useState(true);
  const [exportingCsv, setExportingCsv] = useState(false);

  useEffect(() => {
    let active = true;
    fetchDepartments()
      .then((list) => {
        if (active) setDepartments(list);
      })
      .catch(() => {
        // Non-fatal; department filter falls back to all departments.
      });
    return () => {
      active = false;
    };
  }, []);

  const loadRecap = useCallback(async (month: string, departmentId: string) => {
    if (!MONTH_FORMAT_REGEX.test(month)) {
      setMonthInputError('Format bulan harus YYYY-MM.');
      return;
    }

    setMonthInputError(null);
    setRecapLoading(true);
    setRecapError(null);

    try {
      const data = await fetchMonthlyRecap(month, departmentId);
      setRecap(data);
      setRecapDirty(false);
    } catch (error) {
      setRecapError(
        error instanceof Error && !(error instanceof SyntaxError)
          ? error.message
          : 'Gagal memuat rekap bulanan.'
      );
    } finally {
      setRecapLoading(false);
    }
  }, []);

  const markRecapDirty = useCallback(() => {
    setRecapDirty(true);
  }, []);

  const ensureRecapLoaded = useCallback(() => {
    if (recapDirty) {
      void loadRecap(selectedMonth, selectedDepartmentId);
    }
  }, [loadRecap, recapDirty, selectedDepartmentId, selectedMonth]);

  const handleMonthChange = useCallback(
    (nextMonth: string) => {
      setSelectedMonth(nextMonth);
      if (MONTH_FORMAT_REGEX.test(nextMonth)) {
        setMonthInputError(null);
        void loadRecap(nextMonth, selectedDepartmentId);
      } else {
        setMonthInputError('Format bulan harus YYYY-MM.');
      }
    },
    [loadRecap, selectedDepartmentId]
  );

  const handleDepartmentChange = useCallback(
    (nextDepartmentId: string) => {
      setSelectedDepartmentId(nextDepartmentId);
      if (MONTH_FORMAT_REGEX.test(selectedMonth)) {
        void loadRecap(selectedMonth, nextDepartmentId);
      }
    },
    [loadRecap, selectedMonth]
  );

  const handleExportCsv = useCallback(async () => {
    if (!MONTH_FORMAT_REGEX.test(selectedMonth)) {
      setMonthInputError('Format bulan harus YYYY-MM.');
      return;
    }

    setExportingCsv(true);
    try {
      await downloadMonthlyRecapCsv(selectedMonth, selectedDepartmentId);
      showToast({
        type: 'success',
        title: 'Ekspor CSV berhasil',
        description: `File rekap-absensi-${selectedMonth}.csv siap diunduh.`,
      });
    } catch (error) {
      const message =
        error instanceof Error && !(error instanceof SyntaxError)
          ? error.message
          : 'Gagal mengekspor CSV rekap bulanan.';
      showToast({
        type: 'error',
        title: 'Ekspor CSV gagal',
        description: message,
      });
    } finally {
      setExportingCsv(false);
    }
  }, [selectedDepartmentId, selectedMonth, showToast]);

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'Semua Departemen' },
      ...departments.map((dept) => ({ value: dept.id, label: dept.name })),
    ],
    [departments]
  );

  return {
    selectedMonth,
    monthInputError,
    selectedDepartmentId,
    departmentOptions,
    recap,
    recapLoading,
    recapError,
    exportingCsv,
    loadRecap,
    markRecapDirty,
    ensureRecapLoaded,
    handleMonthChange,
    handleDepartmentChange,
    handleExportCsv,
  };
}

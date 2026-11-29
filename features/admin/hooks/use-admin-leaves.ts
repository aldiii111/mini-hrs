'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/toast-provider';
import {
  fetchAllLeaveRequests,
  reviewLeaveRequest,
} from '../action/admin.action';
import type {
  AdminLeaveRequestDTO,
  LeaveStatusFilter,
  ReviewModalState,
} from '../type';

export function useAdminLeaves(
  reviewerId: string,
  onApprovedOrRejected?: () => void
) {
  const { showToast } = useToast();

  const [leaveRequests, setLeaveRequests] = useState<AdminLeaveRequestDTO[]>(
    []
  );
  const [leaveLoading, setLeaveLoading] = useState(true);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<LeaveStatusFilter>('ALL');
  const [confirmAction, setConfirmAction] = useState<ReviewModalState | null>(
    null
  );
  const [submittingReview, setSubmittingReview] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const reloadLeaves = useCallback(async () => {
    setLeaveLoading(true);
    setLeaveError(null);
    try {
      const requests = await fetchAllLeaveRequests();
      setLeaveRequests(requests);
    } catch (error) {
      setLeaveError(
        error instanceof Error && !(error instanceof SyntaxError)
          ? error.message
          : 'Gagal memuat daftar pengajuan cuti karyawan.'
      );
    } finally {
      setLeaveLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAllLeaveRequests()
      .then((requests) => {
        if (!active) return;
        setLeaveRequests(requests);
        setLeaveError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLeaveError(
          error instanceof Error && !(error instanceof SyntaxError)
            ? error.message
            : 'Gagal memuat daftar pengajuan cuti karyawan.'
        );
      })
      .finally(() => {
        if (active) {
          setLeaveLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const leaveCounts = useMemo(() => {
    const counts = { ALL: 0, PENDING: 0, APPROVED: 0, REJECTED: 0 };
    for (const item of leaveRequests) {
      counts.ALL += 1;
      counts[item.status] += 1;
    }
    return counts;
  }, [leaveRequests]);

  const filteredLeaveRequests = useMemo(() => {
    if (statusFilter === 'ALL') return leaveRequests;
    return leaveRequests.filter((item) => item.status === statusFilter);
  }, [leaveRequests, statusFilter]);

  const openConfirmModal = useCallback(
    (type: 'approve' | 'reject', request: AdminLeaveRequestDTO) => {
      setModalError(null);
      setConfirmAction({ type, request });
    },
    []
  );

  const closeConfirmModal = useCallback(() => {
    if (submittingReview) return;
    setConfirmAction(null);
    setModalError(null);
  }, [submittingReview]);

  const handleConfirmReview = useCallback(async () => {
    if (!confirmAction) return;

    setSubmittingReview(true);
    setModalError(null);

    try {
      const result = await reviewLeaveRequest({
        leaveId: confirmAction.request.id,
        action: confirmAction.type,
        reviewedById: reviewerId,
      });

      if (!result.ok) {
        setModalError(result.error);
        showToast({
          type: 'error',
          title: 'Tinjauan gagal',
          description: result.error,
        });
        if (result.status === 409) {
          void reloadLeaves();
        }
        return;
      }

      if (result.request) {
        const updatedRequest = result.request;
        setLeaveRequests((prev) =>
          prev.map((item) =>
            item.id === updatedRequest.id ? updatedRequest : item
          )
        );
      } else {
        void reloadLeaves();
      }

      onApprovedOrRejected?.();
      setConfirmAction(null);

      showToast({
        type: 'success',
        title:
          confirmAction.type === 'approve'
            ? 'Pengajuan cuti disetujui'
            : 'Pengajuan cuti ditolak',
        description: `${confirmAction.request.requestNumber} milik ${confirmAction.request.employeeName} telah diperbarui.`,
      });
    } catch {
      const fallback = 'Terjadi gangguan jaringan saat memproses pengajuan.';
      setModalError(fallback);
      showToast({
        type: 'error',
        title: 'Tinjauan gagal',
        description: fallback,
      });
    } finally {
      setSubmittingReview(false);
    }
  }, [confirmAction, onApprovedOrRejected, reloadLeaves, reviewerId, showToast]);

  return {
    leaveRequests,
    filteredLeaveRequests,
    leaveCounts,
    leaveLoading,
    leaveError,
    statusFilter,
    setStatusFilter,
    confirmAction,
    submittingReview,
    modalError,
    reloadLeaves,
    openConfirmModal,
    closeConfirmModal,
    handleConfirmReview,
  };
}

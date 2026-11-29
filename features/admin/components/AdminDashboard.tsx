'use client';

import { useState } from 'react';
import { CalendarCheck, CalendarDays } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { useAdminLeaves } from '../hooks/use-admin-leaves';
import { useAdminRecap } from '../hooks/use-admin-recap';
import type { AdminDashboardProps, AdminTabKey } from '../type';
import { LeaveApprovalTab } from './LeaveApprovalTab';
import { MonthlyRecapTab } from './MonthlyRecapTab';

export function AdminDashboard({
  reviewerId,
  reviewerName,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('leave');

  const recapState = useAdminRecap();
  const leavesState = useAdminLeaves(reviewerId, recapState.markRecapDirty);

  const handleTabChange = (nextValue: unknown) => {
    const nextTab = nextValue === 'recap' ? 'recap' : 'leave';
    setActiveTab(nextTab);
    if (nextTab === 'recap') {
      recapState.ensureRecapLoaded();
    }
  };

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TabsList aria-label="Menu Panel Admin HR">
          <TabsTrigger value="leave">
            <CalendarCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Pengajuan Cuti</span>
            {leavesState.leaveCounts.PENDING > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#FFF5E5] px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[#9A5B00]">
                {leavesState.leaveCounts.PENDING}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="recap">
            <CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Rekap Bulanan</span>
          </TabsTrigger>
        </TabsList>

        <p className="text-sm text-[#6E6E73]">
          Peninjau aktif:{' '}
          <span className="font-medium text-[#1D1D1F] tabular-nums">{reviewerName}</span>
        </p>
      </div>

      <TabsContent value="leave">
        <LeaveApprovalTab
          filteredLeaveRequests={leavesState.filteredLeaveRequests}
          leaveCounts={leavesState.leaveCounts}
          leaveLoading={leavesState.leaveLoading}
          leaveError={leavesState.leaveError}
          statusFilter={leavesState.statusFilter}
          onStatusFilterChange={leavesState.setStatusFilter}
          onReload={() => void leavesState.reloadLeaves()}
          confirmAction={leavesState.confirmAction}
          submittingReview={leavesState.submittingReview}
          modalError={leavesState.modalError}
          onOpenConfirmModal={leavesState.openConfirmModal}
          onCloseConfirmModal={leavesState.closeConfirmModal}
          onConfirmReview={() => void leavesState.handleConfirmReview()}
        />
      </TabsContent>

      <TabsContent value="recap">
        <MonthlyRecapTab
          selectedMonth={recapState.selectedMonth}
          monthInputError={recapState.monthInputError}
          selectedDepartmentId={recapState.selectedDepartmentId}
          departmentOptions={recapState.departmentOptions}
          recap={recapState.recap}
          recapLoading={recapState.recapLoading}
          recapError={recapState.recapError}
          exportingCsv={recapState.exportingCsv}
          onMonthChange={recapState.handleMonthChange}
          onDepartmentChange={recapState.handleDepartmentChange}
          onRefresh={() =>
            void recapState.loadRecap(
              recapState.selectedMonth,
              recapState.selectedDepartmentId
            )
          }
          onExportCsv={() => void recapState.handleExportCsv()}
        />
      </TabsContent>
    </Tabs>
  );
}

'use client';

import { useAttendance, useWibLiveClock } from '../hooks/use-attendance';
import type { AttendanceSectionProps } from '../type';
import { AttendanceHistoryCard } from './AttendanceHistoryCard';
import { ClockActionCard } from './ClockActionCard';
import { TodayStatusCard } from './TodayStatusCard';

export function AttendanceSection({
  employeeId,
  employeeName,
}: AttendanceSectionProps) {
  const { liveClockLabel, liveDateLabel } = useWibLiveClock();
  const {
    today,
    history,
    isLoading,
    error,
    submittingAction,
    canClockIn,
    canClockOut,
    loadAttendance,
    handleClockAction,
  } = useAttendance(employeeId);

  return (
    <section aria-labelledby="attendance-heading" className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ClockActionCard
          employeeName={employeeName}
          liveClockLabel={liveClockLabel}
          liveDateLabel={liveDateLabel}
          today={today}
          isLoading={isLoading}
          error={error}
          canClockIn={canClockIn}
          canClockOut={canClockOut}
          submittingAction={submittingAction}
          onClockAction={(action) => void handleClockAction(action)}
        />
        <TodayStatusCard
          employeeName={employeeName}
          today={today}
          isLoading={isLoading}
          error={error}
          onRetry={() => void loadAttendance()}
        />
      </div>

      <AttendanceHistoryCard
        history={history}
        isLoading={isLoading}
        error={error}
        onRetry={() => void loadAttendance()}
      />
    </section>
  );
}

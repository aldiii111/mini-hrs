import type { AttendanceDTO, AttendanceStatus } from '@/lib/attendance';

export type { AttendanceDTO, AttendanceStatus };

export interface AttendanceSectionProps {
  employeeId: string;
  employeeName: string;
}

export interface AttendanceApiResponse {
  today: AttendanceDTO | null;
  history: AttendanceDTO[];
}

export interface AttendanceMutationResponse {
  attendance?: AttendanceDTO;
  error?: string;
  unauthorized?: boolean;
}

export type ClockActionType = 'clock-in' | 'clock-out';

export interface LiveWibClockState {
  liveClockLabel: string;
  liveDateLabel: string;
}

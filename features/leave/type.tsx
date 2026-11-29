export type LeaveCode = 'ANNUAL' | 'SICK';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveTypeDTO {
  id: string;
  code: LeaveCode;
  name: string;
  deductsBalance: boolean;
}

export interface HolidayDTO {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
}

export interface LeaveBalanceDTO {
  year: number;
  quota: number;
  used: number;
  pending: number;
  remaining: number;
  available: number;
}

export interface LeaveRequestDTO {
  id: string;
  requestNumber: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeCode: LeaveCode;
  leaveTypeName: string;
  deductsBalance: boolean;
  startDate: string;
  endDate: string;
  workingDays: number;
  reason: string;
  status: LeaveStatus;
  reviewedById: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface LeaveSectionProps {
  employeeId: string;
  onBalanceChanged?: () => void;
}

export interface LeaveRequestModalProps {
  open: boolean;
  onClose: () => void;
  employeeId: string;
  leaveTypes: LeaveTypeDTO[];
  balance: LeaveBalanceDTO | null;
  holidays?: readonly HolidayDTO[];
  onSuccess: (created: LeaveRequestDTO, nextBalance: LeaveBalanceDTO) => void;
}

export interface LeavePreviewInfo {
  valid: boolean;
  workingDays: number;
  tone: 'neutral' | 'warning' | 'info';
  message: string;
}

export interface SubmitLeavePayload {
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason: string;
}

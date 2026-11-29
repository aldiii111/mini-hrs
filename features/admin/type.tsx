import type { MonthlyRecapResult, MonthlyRecapRow } from '@/lib/recap';

export type { MonthlyRecapResult, MonthlyRecapRow };

export interface AdminDashboardProps {
  reviewerId: string;
  reviewerName: string;
}

export type AdminTabKey = 'leave' | 'recap';
export type LeaveStatusFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface DepartmentDTO {
  id: string;
  name: string;
}

export interface AdminLeaveRequestDTO {
  id: string;
  requestNumber: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeCode: 'ANNUAL' | 'SICK';
  leaveTypeName: string;
  deductsBalance: boolean;
  startDate: string;
  endDate: string;
  workingDays: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedById: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ReviewModalState {
  type: 'approve' | 'reject';
  request: AdminLeaveRequestDTO;
}

export type MonthlyRecapResponse = MonthlyRecapResult;

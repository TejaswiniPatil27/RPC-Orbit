import { Response } from 'express';
import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    getDashboardSummary(): Promise<{
        date: Date;
        totalActiveEmployees: number;
        present: number;
        absent: number;
        onLeave: number;
        workFromHome: number;
        late: number;
        pendingTasks: number;
        overdueTasks: number;
        pendingApprovals: number;
        pendingLeaves: number;
        pendingCorrections: number;
        pendingWfh: number;
        upcomingHolidays: {
            id: string;
            name: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            date: Date;
            year: number;
        }[];
    }>;
    exportExcel(startDate: string, endDate: string, res: Response): Promise<void>;
    exportPdf(startDate: string, endDate: string, res: Response): Promise<void>;
    getLeaveReport(month?: string, employeeId?: string, departmentId?: string): Promise<{
        month: string;
        summary: {
            totalRequests: number;
            approvedDays: number;
            pendingRequests: number;
            rejectedRequests: number;
            byType: {
                PAID: number;
                UNPAID: number;
                HALF_DAY: number;
            };
        };
        records: {
            id: string;
            employeeId: string;
            employeeCode: string;
            employeeName: string;
            department: string;
            leaveType: import(".prisma/client").$Enums.LeaveType;
            startDate: string;
            endDate: string;
            totalDays: number;
            status: import(".prisma/client").$Enums.RequestStatus;
            isSickLeave: boolean;
            isSandwichFlagged: boolean;
            reason: string;
            reviewRemarks: string;
        }[];
    }>;
    exportLeaveExcel(month: string, employeeId: string, departmentId: string, res: Response): Promise<void>;
    exportLeavePdf(month: string, employeeId: string, departmentId: string, res: Response): Promise<void>;
}

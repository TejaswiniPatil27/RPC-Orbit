import { PrismaService } from '../prisma/prisma.service';
export interface LeaveReportFilter {
    month?: string;
    employeeId?: string;
    departmentId?: string;
}
export declare class ReportsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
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
    exportAttendanceExcel(startDate: string, endDate: string): Promise<Buffer>;
    exportAttendancePdf(startDate: string, endDate: string): Promise<Buffer>;
    private resolveMonthRange;
    private fetchLeaveReportData;
    getLeaveReport(filter: LeaveReportFilter): Promise<{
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
    exportLeaveExcel(filter: LeaveReportFilter): Promise<Buffer>;
    exportLeavePdf(filter: LeaveReportFilter): Promise<Buffer>;
}

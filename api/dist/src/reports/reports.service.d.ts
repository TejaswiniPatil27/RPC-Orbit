import { PrismaService } from '../prisma/prisma.service';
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
}

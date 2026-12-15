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
}

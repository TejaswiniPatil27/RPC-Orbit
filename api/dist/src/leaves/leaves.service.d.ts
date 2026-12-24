import { RequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { ApplyLeaveDto, CreateHolidayDto, UpdateLeaveRuleDto } from './dto/leave.dto';
export declare class LeavesService {
    private readonly prisma;
    private readonly notifications;
    private readonly audit;
    constructor(prisma: PrismaService, notifications: NotificationsService, audit: AuditService);
    getLeaveRules(): Promise<{
        id: string;
        updatedAt: Date;
        annualPaidLeaveQuota: number;
        quotaWindowStartMonth: number;
        quotaWindowEndMonth: number;
        sickLeaveMedCertMinDays: number;
        enableSandwichLeaveFlag: boolean;
        halfDayHours: number;
    }>;
    updateLeaveRules(dto: UpdateLeaveRuleDto, actorId: string): Promise<{
        id: string;
        updatedAt: Date;
        annualPaidLeaveQuota: number;
        quotaWindowStartMonth: number;
        quotaWindowEndMonth: number;
        sickLeaveMedCertMinDays: number;
        enableSandwichLeaveFlag: boolean;
        halfDayHours: number;
    }>;
    getMyBalance(employeeId: string): Promise<{
        annualPaidQuota: number;
        usedPaid: number;
        remainingPaid: number;
        rules: {
            id: string;
            updatedAt: Date;
            annualPaidLeaveQuota: number;
            quotaWindowStartMonth: number;
            quotaWindowEndMonth: number;
            sickLeaveMedCertMinDays: number;
            enableSandwichLeaveFlag: boolean;
            halfDayHours: number;
        };
    }>;
    applyLeave(employeeId: string, dto: ApplyLeaveDto): Promise<{
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        totalDays: number;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
    }>;
    getMyLeaves(employeeId: string): Promise<{
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        totalDays: number;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
    }[]>;
    getAllLeaves(status?: RequestStatus): Promise<({
        employee: {
            id: string;
            department: {
                name: string;
            } | null;
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        totalDays: number;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
    })[]>;
    reviewLeave(id: string, status: RequestStatus, remarks: string, reviewerId: string): Promise<{
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        totalDays: number;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
    }>;
    getHolidays(year?: number): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        year: number;
    }[]>;
    createHoliday(dto: CreateHolidayDto, actorId: string): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        year: number;
    }>;
    deleteHoliday(id: string, actorId: string): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        year: number;
    }>;
}

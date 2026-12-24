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
        annualPaidLeaveQuota: number;
        quotaWindowStartMonth: number;
        quotaWindowEndMonth: number;
        sickLeaveMedCertMinDays: number;
        enableSandwichLeaveFlag: boolean;
        halfDayHours: number;
        updatedAt: Date;
    }>;
    updateLeaveRules(dto: UpdateLeaveRuleDto, actorId: string): Promise<{
        id: string;
        annualPaidLeaveQuota: number;
        quotaWindowStartMonth: number;
        quotaWindowEndMonth: number;
        sickLeaveMedCertMinDays: number;
        enableSandwichLeaveFlag: boolean;
        halfDayHours: number;
        updatedAt: Date;
    }>;
    getMyBalance(employeeId: string): Promise<{
        annualPaidQuota: number;
        usedPaid: number;
        remainingPaid: number;
        rules: {
            id: string;
            annualPaidLeaveQuota: number;
            quotaWindowStartMonth: number;
            quotaWindowEndMonth: number;
            sickLeaveMedCertMinDays: number;
            enableSandwichLeaveFlag: boolean;
            halfDayHours: number;
            updatedAt: Date;
        };
    }>;
    applyLeave(employeeId: string, dto: ApplyLeaveDto): Promise<{
        id: string;
        employeeId: string;
        status: import(".prisma/client").$Enums.RequestStatus;
        totalDays: number;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        createdAt: Date;
        reviewedById: string | null;
    }>;
    getMyLeaves(employeeId: string): Promise<{
        id: string;
        employeeId: string;
        status: import(".prisma/client").$Enums.RequestStatus;
        totalDays: number;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        createdAt: Date;
        reviewedById: string | null;
    }[]>;
    getAllLeaves(status?: RequestStatus): Promise<({
        employee: {
            id: string;
            employeeCode: string;
            fullName: string;
            department: {
                name: string;
            } | null;
        };
    } & {
        id: string;
        employeeId: string;
        status: import(".prisma/client").$Enums.RequestStatus;
        totalDays: number;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        createdAt: Date;
        reviewedById: string | null;
    })[]>;
    reviewLeave(id: string, status: RequestStatus, remarks: string, reviewerId: string): Promise<{
        id: string;
        employeeId: string;
        status: import(".prisma/client").$Enums.RequestStatus;
        totalDays: number;
        leaveType: import(".prisma/client").$Enums.LeaveType;
        startDate: Date;
        endDate: Date;
        isSickLeave: boolean;
        medicalCertS3Key: string | null;
        isEmergency: boolean;
        isSandwichFlagged: boolean;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        createdAt: Date;
        reviewedById: string | null;
    }>;
    getHolidays(year?: number): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
        date: Date;
        year: number;
    }[]>;
    createHoliday(dto: CreateHolidayDto, actorId: string): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
        date: Date;
        year: number;
    }>;
    deleteHoliday(id: string, actorId: string): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
        date: Date;
        year: number;
    }>;
}

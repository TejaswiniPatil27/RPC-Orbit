import { RequestStatus } from '@prisma/client';
import { LeavesService } from './leaves.service';
import { ApplyLeaveDto, CreateHolidayDto, UpdateLeaveRuleDto } from './dto/leave.dto';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class LeavesController {
    private readonly leavesService;
    constructor(leavesService: LeavesService);
    getMyBalance(user: AuthUser): Promise<{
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
    applyLeave(user: AuthUser, dto: ApplyLeaveDto): Promise<{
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
    getMyLeaves(user: AuthUser): Promise<{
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
    reviewLeave(id: string, body: {
        status: RequestStatus;
        remarks: string;
    }, user: AuthUser): Promise<{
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
    updateLeaveRules(dto: UpdateLeaveRuleDto, user: AuthUser): Promise<{
        id: string;
        annualPaidLeaveQuota: number;
        quotaWindowStartMonth: number;
        quotaWindowEndMonth: number;
        sickLeaveMedCertMinDays: number;
        enableSandwichLeaveFlag: boolean;
        halfDayHours: number;
        updatedAt: Date;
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
    createHoliday(dto: CreateHolidayDto, user: AuthUser): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
        date: Date;
        year: number;
    }>;
    deleteHoliday(id: string, user: AuthUser): Promise<{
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

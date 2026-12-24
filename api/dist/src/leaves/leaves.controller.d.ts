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
            updatedAt: Date;
            annualPaidLeaveQuota: number;
            quotaWindowStartMonth: number;
            quotaWindowEndMonth: number;
            sickLeaveMedCertMinDays: number;
            enableSandwichLeaveFlag: boolean;
            halfDayHours: number;
        };
    }>;
    applyLeave(user: AuthUser, dto: ApplyLeaveDto): Promise<{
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
    getMyLeaves(user: AuthUser): Promise<{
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
    reviewLeave(id: string, body: {
        status: RequestStatus;
        remarks: string;
    }, user: AuthUser): Promise<{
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
    updateLeaveRules(dto: UpdateLeaveRuleDto, user: AuthUser): Promise<{
        id: string;
        updatedAt: Date;
        annualPaidLeaveQuota: number;
        quotaWindowStartMonth: number;
        quotaWindowEndMonth: number;
        sickLeaveMedCertMinDays: number;
        enableSandwichLeaveFlag: boolean;
        halfDayHours: number;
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
    createHoliday(dto: CreateHolidayDto, user: AuthUser): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        year: number;
    }>;
    deleteHoliday(id: string, user: AuthUser): Promise<{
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

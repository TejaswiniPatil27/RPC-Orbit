import { LeaveType } from '@prisma/client';
export declare class ApplyLeaveDto {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    totalDays: number;
    isSickLeave?: boolean;
    medicalCertS3Key?: string;
    isEmergency?: boolean;
    reason: string;
}
export declare class CreateHolidayDto {
    name: string;
    date: string;
    description?: string;
}
export declare class UpdateLeaveRuleDto {
    annualPaidLeaveQuota?: number;
    quotaWindowStartMonth?: number;
    quotaWindowEndMonth?: number;
    sickLeaveMedCertMinDays?: number;
    enableSandwichLeaveFlag?: boolean;
    halfDayHours?: number;
}

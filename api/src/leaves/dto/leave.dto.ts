import { IsEnum, IsDateString, IsNumber, IsBoolean, IsOptional, IsString } from 'class-validator';
import { LeaveType } from '@prisma/client';

export class ApplyLeaveDto {
  @IsEnum(LeaveType) leaveType: LeaveType;
  @IsDateString() startDate: string;
  @IsDateString() endDate: string;
  @IsNumber() totalDays: number;
  @IsOptional() @IsBoolean() isSickLeave?: boolean;
  @IsOptional() @IsString() medicalCertS3Key?: string;
  @IsOptional() @IsBoolean() isEmergency?: boolean;
  @IsString() reason: string;
}

export class CreateHolidayDto {
  @IsString() name: string;
  @IsDateString() date: string;
  @IsOptional() @IsString() description?: string;
}

export class UpdateLeaveRuleDto {
  @IsOptional() @IsNumber() annualPaidLeaveQuota?: number;
  @IsOptional() @IsNumber() quotaWindowStartMonth?: number;
  @IsOptional() @IsNumber() quotaWindowEndMonth?: number;
  @IsOptional() @IsNumber() sickLeaveMedCertMinDays?: number;
  @IsOptional() @IsBoolean() enableSandwichLeaveFlag?: boolean;
  @IsOptional() @IsNumber() halfDayHours?: number;
}

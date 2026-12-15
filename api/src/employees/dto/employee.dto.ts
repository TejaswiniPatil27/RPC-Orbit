import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsInt,
  IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole, EmploymentType, EmploymentStatus } from '@prisma/client';

export class CreateEmployeeDto {
  @ApiProperty()
  @IsString()
  fullName: string;

  @ApiProperty({ example: 'john.doe@rpc.com' })
  @IsString()
  loginEmail: string;

  @ApiProperty({ required: false, default: 'RpcOrbit@2026' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ enum: UserRole, default: UserRole.EMPLOYEE })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  departmentId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  designationId?: string;

  @ApiProperty({ example: '2026-01-01' })
  @IsDateString()
  joiningDate: string;

  @ApiProperty({ enum: EmploymentType, default: EmploymentType.FULL_TIME })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  mobileNumber?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  personalEmail?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  reportingManagerId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ required: false, default: '10:00' })
  @IsOptional()
  @IsString()
  shiftStartTime?: string;

  @ApiProperty({ required: false, default: '18:30' })
  @IsOptional()
  @IsString()
  shiftEndTime?: string;

  @ApiProperty({ required: false, default: 15 })
  @IsOptional()
  @IsInt()
  graceMinutes?: number;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  isFlexibleShift?: boolean;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  isWfhDefault?: boolean;

  @ApiProperty({ required: false, type: [Number] })
  @IsOptional()
  @IsArray()
  customWeeklyOffDays?: number[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class UpdateEmployeeDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsEnum(UserRole) role?: UserRole;
  @IsOptional() @IsString() departmentId?: string;
  @IsOptional() @IsString() designationId?: string;
  @IsOptional() @IsEnum(EmploymentType) employmentType?: EmploymentType;
  @IsOptional() @IsString() mobileNumber?: string;
  @IsOptional() @IsString() personalEmail?: string;
  @IsOptional() @IsString() reportingManagerId?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() shiftStartTime?: string;
  @IsOptional() @IsString() shiftEndTime?: string;
  @IsOptional() @IsInt() graceMinutes?: number;
  @IsOptional() @IsBoolean() isFlexibleShift?: boolean;
  @IsOptional() @IsBoolean() isWfhDefault?: boolean;
  @IsOptional() @IsArray() customWeeklyOffDays?: number[];
  @IsOptional() @IsString() remarks?: string;
}

export class ExitEmployeeDto {
  @ApiProperty({ enum: [EmploymentStatus.ON_NOTICE, EmploymentStatus.RESIGNED, EmploymentStatus.RELIEVED, EmploymentStatus.TERMINATED] })
  @IsEnum(EmploymentStatus)
  employmentStatus: EmploymentStatus;

  @ApiProperty({ example: '2026-12-31' })
  @IsDateString()
  exitDate: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  noticePeriodDays?: number;

  @ApiProperty()
  @IsString()
  exitReason: string;
}

import { UserRole, EmploymentType, EmploymentStatus } from '@prisma/client';
export declare class SaveEmployeeDto {
    id?: string;
    fullName?: string;
    loginEmail?: string;
    password?: string;
    role?: UserRole;
    departmentId?: string | null;
    designationId?: string | null;
    joiningDate?: string;
    employmentType?: EmploymentType;
    mobileNumber?: string | null;
    personalEmail?: string | null;
    reportingManagerId?: string | null;
    address?: string | null;
    shiftStartTime?: string;
    shiftEndTime?: string;
    graceMinutes?: number;
    isFlexibleShift?: boolean;
    isWfhDefault?: boolean;
    customWeeklyOffDays?: number[];
    remarks?: string | null;
}
export declare class CreateEmployeeDto {
    fullName: string;
    loginEmail: string;
    password?: string;
    role?: UserRole;
    departmentId?: string;
    designationId?: string;
    joiningDate: string;
    employmentType?: EmploymentType;
    mobileNumber?: string;
    personalEmail?: string;
    reportingManagerId?: string;
    address?: string;
    shiftStartTime?: string;
    shiftEndTime?: string;
    graceMinutes?: number;
    isFlexibleShift?: boolean;
    isWfhDefault?: boolean;
    customWeeklyOffDays?: number[];
    remarks?: string;
}
export declare class UpdateEmployeeDto {
    fullName?: string;
    role?: UserRole;
    departmentId?: string | null;
    designationId?: string | null;
    joiningDate?: string;
    employmentType?: EmploymentType;
    mobileNumber?: string | null;
    personalEmail?: string | null;
    reportingManagerId?: string | null;
    address?: string | null;
    shiftStartTime?: string;
    shiftEndTime?: string;
    graceMinutes?: number;
    isFlexibleShift?: boolean;
    isWfhDefault?: boolean;
    customWeeklyOffDays?: number[];
    remarks?: string | null;
}
export declare class ExitEmployeeDto {
    employmentStatus: EmploymentStatus;
    exitDate: string;
    noticePeriodDays?: number;
    exitReason: string;
}

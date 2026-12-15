import { PunchMode } from '@prisma/client';
export declare class PunchInDto {
    mode: PunchMode;
    latitude: number;
    longitude: number;
    address?: string;
    geofenceId?: string;
}
export declare class PunchOutDto {
    latitude?: number;
    longitude?: number;
}
export declare class SubmitDailyWorkStatusDto {
    summary: string;
    tasksCompleted?: string;
}
export declare class CreateGeofenceDto {
    name: string;
    address?: string;
    latitude: number;
    longitude: number;
    radiusMeters?: number;
    isOffice?: boolean;
}
export declare class UpdateGeofenceDto {
    name?: string;
    address?: string;
    latitude?: number;
    longitude?: number;
    radiusMeters?: number;
    isOffice?: boolean;
    isActive?: boolean;
}
export declare class RequestCorrectionDto {
    date: string;
    requestedPunchIn?: string;
    requestedPunchOut?: string;
    reason: string;
}
export declare class RequestWfhDto {
    date: string;
    reason: string;
}

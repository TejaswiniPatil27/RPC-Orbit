import { RequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PunchInDto, PunchOutDto, SubmitDailyWorkStatusDto, CreateGeofenceDto, UpdateGeofenceDto, RequestCorrectionDto, RequestWfhDto } from './dto/attendance.dto';
export declare class AttendanceService {
    private readonly prisma;
    private readonly audit;
    private readonly notifications;
    constructor(prisma: PrismaService, audit: AuditService, notifications: NotificationsService);
    private getTodayDateOnly;
    private computeLateMinutes;
    punchIn(employeeId: string, dto: PunchInDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        remarks: string | null;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        employeeId: string;
        geofenceId: string | null;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
    }>;
    submitDailyWorkStatus(employeeId: string, dto: SubmitDailyWorkStatusDto): Promise<{
        id: string;
        date: Date;
        employeeId: string;
        summary: string;
        tasksCompleted: string | null;
        attendanceRecordId: string;
        hodRemarks: string | null;
        submittedAt: Date;
    }>;
    punchOut(employeeId: string, dto: PunchOutDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        remarks: string | null;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        employeeId: string;
        geofenceId: string | null;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
    }>;
    getTodayStatus(employeeId: string): Promise<{
        date: Date;
        record: ({
            dailyWorkStatus: {
                id: string;
                date: Date;
                employeeId: string;
                summary: string;
                tasksCompleted: string | null;
                attendanceRecordId: string;
                hodRemarks: string | null;
                submittedAt: Date;
            } | null;
            geofence: {
                id: string;
                name: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                address: string | null;
                latitude: number;
                longitude: number;
                radiusMeters: number;
                isOffice: boolean;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            date: Date;
            remarks: string | null;
            status: import(".prisma/client").$Enums.AttendanceStatus;
            employeeId: string;
            geofenceId: string | null;
            punchInTime: Date | null;
            punchOutTime: Date | null;
            punchInMode: import(".prisma/client").$Enums.PunchMode | null;
            punchInLat: number | null;
            punchInLng: number | null;
            punchInAddress: string | null;
            punchOutLat: number | null;
            punchOutLng: number | null;
            workingMinutes: number;
            isLate: boolean;
            lateMinutes: number;
            dailyWorkStatusSubmitted: boolean;
        }) | null;
    }>;
    getMyAttendance(employeeId: string, month?: number, year?: number): Promise<({
        dailyWorkStatus: {
            id: string;
            date: Date;
            employeeId: string;
            summary: string;
            tasksCompleted: string | null;
            attendanceRecordId: string;
            hodRemarks: string | null;
            submittedAt: Date;
        } | null;
        geofence: {
            id: string;
            name: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            address: string | null;
            latitude: number;
            longitude: number;
            radiusMeters: number;
            isOffice: boolean;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        remarks: string | null;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        employeeId: string;
        geofenceId: string | null;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
    })[]>;
    getAllAttendance(params: {
        date?: string;
        departmentId?: string;
        employeeId?: string;
    }): Promise<({
        employee: {
            id: string;
            department: {
                name: string;
            } | null;
            designation: {
                name: string;
            } | null;
            employeeCode: string;
            fullName: string;
        };
        dailyWorkStatus: {
            id: string;
            date: Date;
            employeeId: string;
            summary: string;
            tasksCompleted: string | null;
            attendanceRecordId: string;
            hodRemarks: string | null;
            submittedAt: Date;
        } | null;
        geofence: {
            id: string;
            name: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            address: string | null;
            latitude: number;
            longitude: number;
            radiusMeters: number;
            isOffice: boolean;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        remarks: string | null;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        employeeId: string;
        geofenceId: string | null;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
    })[]>;
    getGeofences(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        address: string | null;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        isOffice: boolean;
    }[]>;
    createGeofence(dto: CreateGeofenceDto): import(".prisma/client").Prisma.Prisma__GeofenceLocationClient<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        address: string | null;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        isOffice: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateGeofence(id: string, dto: UpdateGeofenceDto): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        address: string | null;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        isOffice: boolean;
    }>;
    deleteGeofence(id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
    getWeeklyOffs(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        updatedAt: Date;
        dayOfWeek: number;
        label: string;
        isWeeklyOff: boolean;
    }[]>;
    updateWeeklyOff(dayOfWeek: number, isWeeklyOff: boolean, actorId: string): Promise<{
        id: string;
        updatedAt: Date;
        dayOfWeek: number;
        label: string;
        isWeeklyOff: boolean;
    }>;
    requestCorrection(employeeId: string, dto: RequestCorrectionDto): Promise<{
        id: string;
        createdAt: Date;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        requestedPunchIn: Date | null;
        requestedPunchOut: Date | null;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    }>;
    getCorrectionRequests(status?: RequestStatus): Promise<({
        employee: {
            id: string;
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        requestedPunchIn: Date | null;
        requestedPunchOut: Date | null;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    })[]>;
    reviewCorrection(id: string, status: RequestStatus, remarks: string, reviewerId: string): Promise<{
        id: string;
        createdAt: Date;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        requestedPunchIn: Date | null;
        requestedPunchOut: Date | null;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    }>;
    requestWfh(employeeId: string, dto: RequestWfhDto): Promise<{
        id: string;
        createdAt: Date;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    }>;
    getWfhRequests(status?: RequestStatus): Promise<({
        employee: {
            id: string;
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    })[]>;
    reviewWfh(id: string, status: RequestStatus, remarks: string, reviewerId: string): Promise<{
        id: string;
        createdAt: Date;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        employeeId: string;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    }>;
}

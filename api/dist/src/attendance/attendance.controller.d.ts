import { RequestStatus } from '@prisma/client';
import { AttendanceService } from './attendance.service';
import { PunchInDto, PunchOutDto, SubmitDailyWorkStatusDto, CreateGeofenceDto, UpdateGeofenceDto, RequestCorrectionDto, RequestWfhDto } from './dto/attendance.dto';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class AttendanceController {
    private readonly attendanceService;
    constructor(attendanceService: AttendanceService);
    punchIn(user: AuthUser, dto: PunchInDto): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        geofenceId: string | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
        remarks: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    submitDailyWorkStatus(user: AuthUser, dto: SubmitDailyWorkStatusDto): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        attendanceRecordId: string;
        summary: string;
        tasksCompleted: string | null;
        hodRemarks: string | null;
        submittedAt: Date;
    }>;
    punchOut(user: AuthUser, dto: PunchOutDto): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        geofenceId: string | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
        remarks: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getTodayStatus(user: AuthUser): Promise<{
        date: Date;
        record: ({
            geofence: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                address: string | null;
                latitude: number;
                longitude: number;
                radiusMeters: number;
                isOffice: boolean;
                isActive: boolean;
            } | null;
            dailyWorkStatus: {
                id: string;
                employeeId: string;
                date: Date;
                attendanceRecordId: string;
                summary: string;
                tasksCompleted: string | null;
                hodRemarks: string | null;
                submittedAt: Date;
            } | null;
        } & {
            id: string;
            employeeId: string;
            date: Date;
            status: import(".prisma/client").$Enums.AttendanceStatus;
            punchInTime: Date | null;
            punchOutTime: Date | null;
            punchInMode: import(".prisma/client").$Enums.PunchMode | null;
            punchInLat: number | null;
            punchInLng: number | null;
            punchInAddress: string | null;
            punchOutLat: number | null;
            punchOutLng: number | null;
            geofenceId: string | null;
            workingMinutes: number;
            isLate: boolean;
            lateMinutes: number;
            dailyWorkStatusSubmitted: boolean;
            remarks: string | null;
            createdAt: Date;
            updatedAt: Date;
        }) | null;
    }>;
    getMyAttendance(user: AuthUser, month?: number, year?: number): Promise<({
        geofence: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            address: string | null;
            latitude: number;
            longitude: number;
            radiusMeters: number;
            isOffice: boolean;
            isActive: boolean;
        } | null;
        dailyWorkStatus: {
            id: string;
            employeeId: string;
            date: Date;
            attendanceRecordId: string;
            summary: string;
            tasksCompleted: string | null;
            hodRemarks: string | null;
            submittedAt: Date;
        } | null;
    } & {
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        geofenceId: string | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
        remarks: string | null;
        createdAt: Date;
        updatedAt: Date;
    })[]>;
    getAllAttendance(date?: string, departmentId?: string, employeeId?: string): Promise<({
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
        geofence: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            address: string | null;
            latitude: number;
            longitude: number;
            radiusMeters: number;
            isOffice: boolean;
            isActive: boolean;
        } | null;
        dailyWorkStatus: {
            id: string;
            employeeId: string;
            date: Date;
            attendanceRecordId: string;
            summary: string;
            tasksCompleted: string | null;
            hodRemarks: string | null;
            submittedAt: Date;
        } | null;
    } & {
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.AttendanceStatus;
        punchInTime: Date | null;
        punchOutTime: Date | null;
        punchInMode: import(".prisma/client").$Enums.PunchMode | null;
        punchInLat: number | null;
        punchInLng: number | null;
        punchInAddress: string | null;
        punchOutLat: number | null;
        punchOutLng: number | null;
        geofenceId: string | null;
        workingMinutes: number;
        isLate: boolean;
        lateMinutes: number;
        dailyWorkStatusSubmitted: boolean;
        remarks: string | null;
        createdAt: Date;
        updatedAt: Date;
    })[]>;
    getGeofences(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        address: string | null;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        isOffice: boolean;
        isActive: boolean;
    }[]>;
    createGeofence(dto: CreateGeofenceDto, user: AuthUser): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        address: string | null;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        isOffice: boolean;
        isActive: boolean;
    }>;
    updateGeofence(id: string, dto: UpdateGeofenceDto, user: AuthUser): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        address: string | null;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        isOffice: boolean;
        isActive: boolean;
    }>;
    deleteGeofence(id: string, user: AuthUser): Promise<{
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
    updateWeeklyOff(dayOfWeek: string, isWeeklyOff: boolean, user: AuthUser): Promise<{
        id: string;
        updatedAt: Date;
        dayOfWeek: number;
        label: string;
        isWeeklyOff: boolean;
    }>;
    requestCorrection(user: AuthUser, dto: RequestCorrectionDto): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        createdAt: Date;
        requestedPunchIn: Date | null;
        requestedPunchOut: Date | null;
        reason: string;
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
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        createdAt: Date;
        requestedPunchIn: Date | null;
        requestedPunchOut: Date | null;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    })[]>;
    reviewCorrection(id: string, body: {
        status: RequestStatus;
        remarks: string;
    }, user: AuthUser): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        createdAt: Date;
        requestedPunchIn: Date | null;
        requestedPunchOut: Date | null;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    }>;
    requestWfh(user: AuthUser, dto: RequestWfhDto): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        createdAt: Date;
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
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        createdAt: Date;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    })[]>;
    reviewWfh(id: string, body: {
        status: RequestStatus;
        remarks: string;
    }, user: AuthUser): Promise<{
        id: string;
        employeeId: string;
        date: Date;
        status: import(".prisma/client").$Enums.RequestStatus;
        createdAt: Date;
        reason: string;
        reviewRemarks: string | null;
        reviewedAt: Date | null;
        reviewedById: string | null;
    }>;
}

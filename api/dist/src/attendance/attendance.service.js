"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttendanceService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const notifications_service_1 = require("../notifications/notifications.service");
const geofence_util_1 = require("../common/utils/geofence.util");
let AttendanceService = class AttendanceService {
    prisma;
    audit;
    notifications;
    constructor(prisma, audit, notifications) {
        this.prisma = prisma;
        this.audit = audit;
        this.notifications = notifications;
    }
    getTodayDateOnly() {
        const now = new Date();
        return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    }
    computeLateMinutes(punchIn, shiftStartTime, graceMinutes, isFlexible) {
        if (isFlexible)
            return { isLate: false, lateMinutes: 0 };
        const [hh, mm] = shiftStartTime.split(':').map(Number);
        const shiftStart = new Date(punchIn);
        shiftStart.setHours(hh, mm, 0, 0);
        const graceCutoff = new Date(shiftStart.getTime() + graceMinutes * 60 * 1000);
        if (punchIn > graceCutoff) {
            const diffMs = punchIn.getTime() - shiftStart.getTime();
            return { isLate: true, lateMinutes: Math.round(diffMs / 60000) };
        }
        return { isLate: false, lateMinutes: 0 };
    }
    async punchIn(employeeId, dto) {
        const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } });
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        const today = this.getTodayDateOnly();
        const existing = await this.prisma.attendanceRecord.findUnique({
            where: { employeeId_date: { employeeId, date: today } },
        });
        if (existing?.punchInTime) {
            throw new common_1.BadRequestException('Already punched in for today');
        }
        let matchedGeofenceId = null;
        if (dto.mode === client_1.PunchMode.GEOFENCE) {
            const geofences = dto.geofenceId
                ? await this.prisma.geofenceLocation.findMany({ where: { id: dto.geofenceId, isActive: true } })
                : await this.prisma.geofenceLocation.findMany({ where: { isActive: true } });
            if (!geofences.length) {
                throw new common_1.BadRequestException('No active geofence locations configured');
            }
            let matched = false;
            let nearest = null;
            for (const gf of geofences) {
                const res = (0, geofence_util_1.isWithinGeofence)(dto.latitude, dto.longitude, gf.latitude, gf.longitude, gf.radiusMeters);
                if (!nearest || res.distanceMeters < nearest.distanceMeters) {
                    nearest = { name: gf.name, distanceMeters: res.distanceMeters, radiusMeters: gf.radiusMeters };
                }
                if (res.inside) {
                    matched = true;
                    matchedGeofenceId = gf.id;
                    break;
                }
            }
            if (!matched) {
                const detail = nearest
                    ? ` Nearest geofence "${nearest.name}" is ${nearest.distanceMeters}m away (allowed: ${nearest.radiusMeters}m). Your GPS: ${dto.latitude.toFixed(5)}, ${dto.longitude.toFixed(5)}.`
                    : '';
                throw new common_1.BadRequestException(`You are outside the allowed office/client-site geofence radius.${detail} Use Live WFH mode if working remotely.`);
            }
        }
        const now = new Date();
        const { isLate, lateMinutes } = this.computeLateMinutes(now, employee.shiftStartTime, employee.graceMinutes, employee.isFlexibleShift);
        const status = dto.mode === client_1.PunchMode.LIVE_WFH ? client_1.AttendanceStatus.WORK_FROM_HOME : client_1.AttendanceStatus.PRESENT;
        const record = await this.prisma.attendanceRecord.upsert({
            where: { employeeId_date: { employeeId, date: today } },
            update: {
                punchInTime: now,
                punchInMode: dto.mode,
                punchInLat: dto.latitude,
                punchInLng: dto.longitude,
                punchInAddress: dto.address,
                geofenceId: matchedGeofenceId,
                status,
                isLate,
                lateMinutes,
            },
            create: {
                employeeId,
                date: today,
                punchInTime: now,
                punchInMode: dto.mode,
                punchInLat: dto.latitude,
                punchInLng: dto.longitude,
                punchInAddress: dto.address,
                geofenceId: matchedGeofenceId,
                status,
                isLate,
                lateMinutes,
            },
        });
        await this.audit.log({
            actorId: employeeId,
            action: 'ATTENDANCE_PUNCH_IN',
            entityType: 'Attendance',
            entityId: record.id,
            before: existing || undefined,
            after: record,
        });
        return record;
    }
    async submitDailyWorkStatus(employeeId, dto) {
        const today = this.getTodayDateOnly();
        const record = await this.prisma.attendanceRecord.findUnique({
            where: { employeeId_date: { employeeId, date: today } },
        });
        if (!record || !record.punchInTime) {
            throw new common_1.BadRequestException('Please punch in before submitting daily work status');
        }
        const employee = await this.prisma.employee.findUnique({
            where: { id: employeeId },
            select: { reportingManagerId: true, fullName: true },
        });
        const result = await this.prisma.$transaction(async (tx) => {
            const workStatus = await tx.dailyWorkStatus.upsert({
                where: { employeeId_date: { employeeId, date: today } },
                update: {
                    summary: dto.summary,
                    tasksCompleted: dto.tasksCompleted,
                    submittedAt: new Date(),
                },
                create: {
                    employeeId,
                    attendanceRecordId: record.id,
                    date: today,
                    summary: dto.summary,
                    tasksCompleted: dto.tasksCompleted,
                },
            });
            await tx.attendanceRecord.update({
                where: { id: record.id },
                data: { dailyWorkStatusSubmitted: true },
            });
            return workStatus;
        });
        if (employee?.reportingManagerId) {
            await this.notifications.notifyUser({
                userId: employee.reportingManagerId,
                title: 'Daily Work Status Submitted',
                body: `${employee.fullName} submitted their daily work update.`,
                type: 'ATTENDANCE',
                entityId: result.id,
            });
        }
        await this.audit.log({
            actorId: employeeId,
            action: 'ATTENDANCE_DAILY_STATUS_SUBMITTED',
            entityType: 'DailyWorkStatus',
            entityId: result.id,
            after: result,
        });
        return result;
    }
    async punchOut(employeeId, dto) {
        const today = this.getTodayDateOnly();
        const record = await this.prisma.attendanceRecord.findUnique({
            where: { employeeId_date: { employeeId, date: today } },
        });
        if (!record || !record.punchInTime) {
            throw new common_1.BadRequestException('No active punch-in found for today');
        }
        if (record.punchOutTime) {
            throw new common_1.BadRequestException('Already punched out for today');
        }
        if (!record.dailyWorkStatusSubmitted) {
            throw new common_1.BadRequestException('DAILY_WORK_STATUS_REQUIRED: You must submit your Daily Work Status to your HOD before punching out.');
        }
        const now = new Date();
        const workingMinutes = Math.max(0, Math.round((now.getTime() - record.punchInTime.getTime()) / 60000));
        const updated = await this.prisma.attendanceRecord.update({
            where: { id: record.id },
            data: {
                punchOutTime: now,
                punchOutLat: dto.latitude,
                punchOutLng: dto.longitude,
                workingMinutes,
            },
        });
        await this.audit.log({
            actorId: employeeId,
            action: 'ATTENDANCE_PUNCH_OUT',
            entityType: 'Attendance',
            entityId: updated.id,
            before: record,
            after: updated,
        });
        return updated;
    }
    async getTodayStatus(employeeId) {
        const today = this.getTodayDateOnly();
        const record = await this.prisma.attendanceRecord.findUnique({
            where: { employeeId_date: { employeeId, date: today } },
            include: { geofence: true, dailyWorkStatus: true },
        });
        return { date: today, record };
    }
    async getMyAttendance(employeeId, month, year) {
        const now = new Date();
        const targetYear = year || now.getUTCFullYear();
        const targetMonth = month || now.getUTCMonth() + 1;
        const start = new Date(Date.UTC(targetYear, targetMonth - 1, 1));
        const end = new Date(Date.UTC(targetYear, targetMonth, 0));
        return this.prisma.attendanceRecord.findMany({
            where: {
                employeeId,
                date: { gte: start, lte: end },
            },
            include: { geofence: true, dailyWorkStatus: true },
            orderBy: { date: 'desc' },
        });
    }
    async getAllAttendance(params) {
        const targetDate = params.date ? new Date(`${params.date}T00:00:00.000Z`) : this.getTodayDateOnly();
        return this.prisma.attendanceRecord.findMany({
            where: {
                date: targetDate,
                employeeId: params.employeeId || undefined,
                employee: params.departmentId ? { departmentId: params.departmentId } : undefined,
            },
            include: {
                employee: {
                    select: {
                        id: true,
                        employeeCode: true,
                        fullName: true,
                        department: { select: { name: true } },
                        designation: { select: { name: true } },
                    },
                },
                geofence: true,
                dailyWorkStatus: true,
            },
            orderBy: { punchInTime: 'asc' },
        });
    }
    getGeofences() {
        return this.prisma.geofenceLocation.findMany({ orderBy: { name: 'asc' } });
    }
    async createGeofence(dto, actorId) {
        const created = await this.prisma.geofenceLocation.create({ data: dto });
        await this.audit.log({
            actorId,
            action: 'GEOFENCE_CREATED',
            entityType: 'GeofenceLocation',
            entityId: created.id,
            after: created,
        });
        return created;
    }
    async updateGeofence(id, dto, actorId) {
        const existing = await this.prisma.geofenceLocation.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Geofence location not found');
        }
        const updated = await this.prisma.geofenceLocation.update({
            where: { id },
            data: dto,
        });
        await this.audit.log({
            actorId,
            action: 'GEOFENCE_UPDATED',
            entityType: 'GeofenceLocation',
            entityId: updated.id,
            before: existing,
            after: updated,
        });
        return updated;
    }
    async deleteGeofence(id, actorId) {
        const existing = await this.prisma.geofenceLocation.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Geofence location not found');
        }
        await this.prisma.$transaction([
            this.prisma.attendanceRecord.updateMany({
                where: { geofenceId: id },
                data: { geofenceId: null },
            }),
            this.prisma.geofenceLocation.delete({ where: { id } }),
        ]);
        await this.audit.log({
            actorId,
            action: 'GEOFENCE_DELETED',
            entityType: 'GeofenceLocation',
            entityId: id,
            before: existing,
        });
        return { deleted: true, id };
    }
    getWeeklyOffs() {
        return this.prisma.weeklyOffConfig.findMany({ orderBy: { dayOfWeek: 'asc' } });
    }
    async updateWeeklyOff(dayOfWeek, isWeeklyOff, actorId) {
        const updated = await this.prisma.weeklyOffConfig.update({
            where: { dayOfWeek },
            data: { isWeeklyOff },
        });
        await this.audit.log({
            actorId,
            action: 'UPDATE_WEEKLY_OFF',
            entityType: 'WeeklyOffConfig',
            entityId: updated.id,
            after: updated,
        });
        return updated;
    }
    async requestCorrection(employeeId, dto) {
        const created = await this.prisma.attendanceCorrectionRequest.create({
            data: {
                employeeId,
                date: new Date(`${dto.date}T00:00:00.000Z`),
                requestedPunchIn: dto.requestedPunchIn ? new Date(dto.requestedPunchIn) : undefined,
                requestedPunchOut: dto.requestedPunchOut ? new Date(dto.requestedPunchOut) : undefined,
                reason: dto.reason,
            },
        });
        await this.audit.log({
            actorId: employeeId,
            action: 'ATTENDANCE_CORRECTION_REQUESTED',
            entityType: 'AttendanceCorrection',
            entityId: created.id,
            after: created,
        });
        return created;
    }
    async getCorrectionRequests(status) {
        return this.prisma.attendanceCorrectionRequest.findMany({
            where: { status: status || undefined },
            include: { employee: { select: { id: true, employeeCode: true, fullName: true } } },
            orderBy: { createdAt: 'desc' },
        });
    }
    async reviewCorrection(id, status, remarks, reviewerId) {
        const existing = await this.prisma.attendanceCorrectionRequest.findUnique({ where: { id } });
        const req = await this.prisma.attendanceCorrectionRequest.update({
            where: { id },
            data: { status, reviewRemarks: remarks, reviewedById: reviewerId, reviewedAt: new Date() },
        });
        if (status === client_1.RequestStatus.APPROVED) {
            await this.prisma.attendanceRecord.upsert({
                where: { employeeId_date: { employeeId: req.employeeId, date: req.date } },
                update: {
                    punchInTime: req.requestedPunchIn || undefined,
                    punchOutTime: req.requestedPunchOut || undefined,
                    status: client_1.AttendanceStatus.PRESENT,
                },
                create: {
                    employeeId: req.employeeId,
                    date: req.date,
                    punchInTime: req.requestedPunchIn,
                    punchOutTime: req.requestedPunchOut,
                    punchInMode: client_1.PunchMode.MANUAL,
                    status: client_1.AttendanceStatus.PRESENT,
                },
            });
        }
        await this.notifications.notifyUser({
            userId: req.employeeId,
            title: `Attendance Correction ${status}`,
            body: remarks || `Your attendance correction request has been ${status.toLowerCase()}.`,
            type: 'ATTENDANCE',
            entityId: id,
        });
        await this.audit.log({
            actorId: reviewerId,
            action: 'ATTENDANCE_CORRECTION_REVIEWED',
            entityType: 'AttendanceCorrection',
            entityId: req.id,
            before: existing || undefined,
            after: req,
        });
        return req;
    }
    async requestWfh(employeeId, dto) {
        const created = await this.prisma.wfhRequest.create({
            data: {
                employeeId,
                date: new Date(`${dto.date}T00:00:00.000Z`),
                reason: dto.reason,
            },
        });
        await this.audit.log({
            actorId: employeeId,
            action: 'WFH_REQUESTED',
            entityType: 'WfhRequest',
            entityId: created.id,
            after: created,
        });
        return created;
    }
    async getWfhRequests(status) {
        return this.prisma.wfhRequest.findMany({
            where: { status: status || undefined },
            include: { employee: { select: { id: true, employeeCode: true, fullName: true } } },
            orderBy: { createdAt: 'desc' },
        });
    }
    async reviewWfh(id, status, remarks, reviewerId) {
        const existing = await this.prisma.wfhRequest.findUnique({ where: { id } });
        const req = await this.prisma.wfhRequest.update({
            where: { id },
            data: { status, reviewRemarks: remarks, reviewedById: reviewerId, reviewedAt: new Date() },
        });
        await this.notifications.notifyUser({
            userId: req.employeeId,
            title: `WFH Request ${status}`,
            body: remarks || `Your WFH request has been ${status.toLowerCase()}.`,
            type: 'ATTENDANCE',
            entityId: id,
        });
        await this.audit.log({
            actorId: reviewerId,
            action: 'WFH_REVIEWED',
            entityType: 'WfhRequest',
            entityId: req.id,
            before: existing || undefined,
            after: req,
        });
        return req;
    }
};
exports.AttendanceService = AttendanceService;
exports.AttendanceService = AttendanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        notifications_service_1.NotificationsService])
], AttendanceService);
//# sourceMappingURL=attendance.service.js.map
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
exports.LeavesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const notifications_service_1 = require("../notifications/notifications.service");
const audit_service_1 = require("../audit/audit.service");
let LeavesService = class LeavesService {
    prisma;
    notifications;
    audit;
    constructor(prisma, notifications, audit) {
        this.prisma = prisma;
        this.notifications = notifications;
        this.audit = audit;
    }
    async getLeaveRules() {
        let rules = await this.prisma.leaveRuleConfig.findFirst();
        if (!rules) {
            rules = await this.prisma.leaveRuleConfig.create({ data: {} });
        }
        return rules;
    }
    async updateLeaveRules(dto, actorId) {
        const rules = await this.getLeaveRules();
        const updated = await this.prisma.leaveRuleConfig.update({
            where: { id: rules.id },
            data: dto,
        });
        await this.audit.log({
            actorId,
            action: 'UPDATE_LEAVE_RULES',
            entityType: 'LeaveRuleConfig',
            entityId: updated.id,
            after: updated,
        });
        return updated;
    }
    async getMyBalance(employeeId) {
        const rules = await this.getLeaveRules();
        const year = new Date().getUTCFullYear();
        const yearStart = new Date(Date.UTC(year, 0, 1));
        const yearEnd = new Date(Date.UTC(year, 11, 31));
        const approvedPaid = await this.prisma.leaveRequest.aggregate({
            where: {
                employeeId,
                leaveType: { in: [client_1.LeaveType.PAID, client_1.LeaveType.HALF_DAY] },
                status: client_1.RequestStatus.APPROVED,
                startDate: { gte: yearStart, lte: yearEnd },
            },
            _sum: { totalDays: true },
        });
        const usedPaid = approvedPaid._sum.totalDays || 0;
        return {
            annualPaidQuota: rules.annualPaidLeaveQuota,
            usedPaid,
            remainingPaid: Math.max(0, rules.annualPaidLeaveQuota - usedPaid),
            rules,
        };
    }
    async applyLeave(employeeId, dto) {
        const rules = await this.getLeaveRules();
        if (dto.isSickLeave && dto.totalDays >= rules.sickLeaveMedCertMinDays && !dto.medicalCertS3Key) {
            throw new common_1.BadRequestException(`Medical certificate is mandatory for sick leave of ${rules.sickLeaveMedCertMinDays} or more days.`);
        }
        const start = new Date(`${dto.startDate}T00:00:00.000Z`);
        const end = new Date(`${dto.endDate}T00:00:00.000Z`);
        let isSandwichFlagged = false;
        if (rules.enableSandwichLeaveFlag) {
            const dayBefore = new Date(start.getTime() - 86400000);
            const dayAfter = new Date(end.getTime() + 86400000);
            const weeklyOffs = await this.prisma.weeklyOffConfig.findMany({ where: { isWeeklyOff: true } });
            const offDays = new Set(weeklyOffs.map((w) => w.dayOfWeek));
            const adjacentHoliday = await this.prisma.holiday.findFirst({
                where: { date: { in: [dayBefore, dayAfter] }, isActive: true },
            });
            if (offDays.has(dayBefore.getUTCDay()) || offDays.has(dayAfter.getUTCDay()) || adjacentHoliday) {
                isSandwichFlagged = true;
            }
        }
        const leave = await this.prisma.leaveRequest.create({
            data: {
                employeeId,
                leaveType: dto.leaveType,
                startDate: start,
                endDate: end,
                totalDays: dto.totalDays,
                isSickLeave: dto.isSickLeave ?? false,
                medicalCertS3Key: dto.medicalCertS3Key,
                isEmergency: dto.isEmergency ?? false,
                isSandwichFlagged,
                reason: dto.reason,
            },
        });
        const emp = await this.prisma.employee.findUnique({
            where: { id: employeeId },
            select: { fullName: true, reportingManagerId: true },
        });
        if (emp?.reportingManagerId) {
            await this.notifications.notifyUser({
                userId: emp.reportingManagerId,
                title: 'New Leave Application',
                body: `${emp.fullName} applied for ${dto.totalDays} day(s) ${dto.leaveType} leave.`,
                type: 'LEAVE',
                entityId: leave.id,
            });
        }
        await this.audit.log({
            actorId: employeeId,
            action: 'APPLY_LEAVE',
            entityType: 'LeaveRequest',
            entityId: leave.id,
            after: leave,
        });
        return leave;
    }
    async getMyLeaves(employeeId) {
        return this.prisma.leaveRequest.findMany({
            where: { employeeId },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getAllLeaves(status) {
        return this.prisma.leaveRequest.findMany({
            where: { status: status || undefined },
            include: {
                employee: {
                    select: { id: true, employeeCode: true, fullName: true, department: { select: { name: true } } },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async reviewLeave(id, status, remarks, reviewerId) {
        const leave = await this.prisma.leaveRequest.findUnique({ where: { id } });
        if (!leave)
            throw new common_1.NotFoundException('Leave request not found');
        const updated = await this.prisma.leaveRequest.update({
            where: { id },
            data: {
                status,
                reviewRemarks: remarks,
                reviewedById: reviewerId,
                reviewedAt: new Date(),
            },
        });
        if (status === client_1.RequestStatus.APPROVED) {
            const attStatus = leave.leaveType === client_1.LeaveType.HALF_DAY ? client_1.AttendanceStatus.HALF_DAY : client_1.AttendanceStatus.LEAVE;
            const cursor = new Date(leave.startDate);
            while (cursor <= leave.endDate) {
                const dt = new Date(cursor);
                await this.prisma.attendanceRecord.upsert({
                    where: { employeeId_date: { employeeId: leave.employeeId, date: dt } },
                    update: { status: attStatus },
                    create: { employeeId: leave.employeeId, date: dt, status: attStatus },
                });
                cursor.setUTCDate(cursor.getUTCDate() + 1);
            }
        }
        await this.notifications.notifyUser({
            userId: leave.employeeId,
            title: `Leave ${status}`,
            body: remarks || `Your leave request has been ${status.toLowerCase()}.`,
            type: 'LEAVE',
            entityId: id,
        });
        await this.audit.log({
            actorId: reviewerId,
            action: `LEAVE_${status}`,
            entityType: 'LeaveRequest',
            entityId: id,
            after: { status, remarks },
        });
        return updated;
    }
    getHolidays(year) {
        return this.prisma.holiday.findMany({
            where: { year: year ? Number(year) : undefined, isActive: true },
            orderBy: { date: 'asc' },
        });
    }
    async createHoliday(dto, actorId) {
        const dt = new Date(`${dto.date}T00:00:00.000Z`);
        const holiday = await this.prisma.holiday.create({
            data: {
                name: dto.name,
                date: dt,
                year: dt.getUTCFullYear(),
                description: dto.description,
            },
        });
        await this.audit.log({
            actorId,
            action: 'CREATE_HOLIDAY',
            entityType: 'Holiday',
            entityId: holiday.id,
            after: holiday,
        });
        return holiday;
    }
    async deleteHoliday(id, actorId) {
        const updated = await this.prisma.holiday.update({
            where: { id },
            data: { isActive: false },
        });
        await this.audit.log({
            actorId,
            action: 'DELETE_HOLIDAY',
            entityType: 'Holiday',
            entityId: id,
        });
        return updated;
    }
};
exports.LeavesService = LeavesService;
exports.LeavesService = LeavesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        notifications_service_1.NotificationsService,
        audit_service_1.AuditService])
], LeavesService);
//# sourceMappingURL=leaves.service.js.map
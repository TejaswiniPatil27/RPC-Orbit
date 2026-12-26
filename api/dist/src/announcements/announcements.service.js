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
exports.AnnouncementsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const notifications_service_1 = require("../notifications/notifications.service");
let AnnouncementsService = class AnnouncementsService {
    prisma;
    audit;
    notifications;
    constructor(prisma, audit, notifications) {
        this.prisma = prisma;
        this.audit = audit;
        this.notifications = notifications;
    }
    async create(dto, actorId) {
        const isActive = dto.isActive ?? true;
        const created = await this.prisma.announcement.create({
            data: {
                title: dto.title.trim(),
                content: dto.content.trim(),
                priority: dto.priority ?? client_1.AnnouncementPriority.NORMAL,
                isPinned: dto.isPinned ?? false,
                isActive,
                expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
                createdById: actorId,
            },
            include: {
                createdBy: {
                    select: { id: true, fullName: true, employeeCode: true },
                },
                _count: { select: { reads: true } },
            },
        });
        await this.audit.log({
            actorId,
            action: 'CREATE_ANNOUNCEMENT',
            entityType: 'Announcement',
            entityId: created.id,
            after: created,
        });
        if (isActive && (dto.sendPush ?? true)) {
            await this.broadcastToActiveEmployees(created);
        }
        return created;
    }
    async broadcastToActiveEmployees(announcement) {
        const activeEmployees = await this.prisma.employee.findMany({
            where: {
                isLoginEnabled: true,
                employmentStatus: { in: [client_1.EmploymentStatus.ACTIVE, client_1.EmploymentStatus.ON_NOTICE] },
            },
            select: { id: true, fcmTokens: true },
        });
        if (!activeEmployees.length)
            return;
        const preview = announcement.content.length > 140
            ? `${announcement.content.slice(0, 137)}...`
            : announcement.content;
        const pushTitle = announcement.priority === client_1.AnnouncementPriority.URGENT
            ? `[URGENT] ${announcement.title}`
            : announcement.title;
        await this.prisma.notification.createMany({
            data: activeEmployees.map((emp) => ({
                userId: emp.id,
                title: pushTitle,
                body: preview,
                type: 'ANNOUNCEMENT',
                entityId: announcement.id,
            })),
        });
        const allTokens = activeEmployees.flatMap((emp) => emp.fcmTokens || []).filter(Boolean);
        const chunkSize = 500;
        for (let i = 0; i < allTokens.length; i += chunkSize) {
            const chunk = allTokens.slice(i, i + chunkSize);
            await this.notifications.sendPush(chunk, pushTitle, preview, {
                type: 'ANNOUNCEMENT',
                entityId: announcement.id,
            });
        }
    }
    async findAllAdmin(filters) {
        const now = new Date();
        const where = {};
        if (filters.priority) {
            where.priority = filters.priority;
        }
        if (filters.search?.trim()) {
            const q = filters.search.trim();
            where.OR = [
                { title: { contains: q, mode: 'insensitive' } },
                { content: { contains: q, mode: 'insensitive' } },
            ];
        }
        if (filters.status === 'active') {
            where.isActive = true;
            where.AND = [
                {
                    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                },
            ];
        }
        else if (filters.status === 'inactive') {
            where.isActive = false;
        }
        else if (filters.status === 'expired') {
            where.expiresAt = { lte: now };
        }
        return this.prisma.announcement.findMany({
            where,
            orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
            include: {
                createdBy: {
                    select: { id: true, fullName: true, employeeCode: true },
                },
                _count: { select: { reads: true } },
            },
        });
    }
    async findAllForEmployee(employeeId) {
        const now = new Date();
        const items = await this.prisma.announcement.findMany({
            where: {
                isActive: true,
                OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
            orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
            include: {
                createdBy: {
                    select: { id: true, fullName: true, employeeCode: true },
                },
                reads: {
                    where: { employeeId },
                    select: { readAt: true },
                },
            },
        });
        const formatted = items.map(({ reads, ...rest }) => ({
            ...rest,
            isRead: reads.length > 0,
            readAt: reads[0]?.readAt ?? null,
        }));
        const unreadCount = formatted.filter((item) => !item.isRead).length;
        return {
            unreadCount,
            items: formatted,
        };
    }
    async update(id, dto, actorId) {
        const existing = await this.prisma.announcement.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Announcement not found');
        }
        const updated = await this.prisma.announcement.update({
            where: { id },
            data: {
                ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
                ...(dto.content !== undefined ? { content: dto.content.trim() } : {}),
                ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
                ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
                ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
                ...(dto.expiresAt !== undefined
                    ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
                    : {}),
            },
            include: {
                createdBy: {
                    select: { id: true, fullName: true, employeeCode: true },
                },
                _count: { select: { reads: true } },
            },
        });
        await this.audit.log({
            actorId,
            action: 'UPDATE_ANNOUNCEMENT',
            entityType: 'Announcement',
            entityId: id,
            before: existing,
            after: updated,
        });
        return updated;
    }
    async remove(id, actorId) {
        const existing = await this.prisma.announcement.findUnique({ where: { id } });
        if (!existing) {
            throw new common_1.NotFoundException('Announcement not found');
        }
        await this.prisma.announcement.delete({ where: { id } });
        await this.audit.log({
            actorId,
            action: 'DELETE_ANNOUNCEMENT',
            entityType: 'Announcement',
            entityId: id,
            before: existing,
        });
        return { deleted: true, id };
    }
    async markRead(id, employeeId) {
        const existing = await this.prisma.announcement.findUnique({
            where: { id },
            select: { id: true },
        });
        if (!existing) {
            throw new common_1.NotFoundException('Announcement not found');
        }
        await this.prisma.announcementRead.upsert({
            where: {
                announcementId_employeeId: {
                    announcementId: id,
                    employeeId,
                },
            },
            create: {
                announcementId: id,
                employeeId,
            },
            update: {},
        });
        return { success: true };
    }
    async markAllRead(employeeId) {
        const now = new Date();
        const unread = await this.prisma.announcement.findMany({
            where: {
                isActive: true,
                OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                reads: { none: { employeeId } },
            },
            select: { id: true },
        });
        if (unread.length > 0) {
            await this.prisma.announcementRead.createMany({
                data: unread.map((item) => ({
                    announcementId: item.id,
                    employeeId,
                })),
                skipDuplicates: true,
            });
        }
        return { markedCount: unread.length };
    }
};
exports.AnnouncementsService = AnnouncementsService;
exports.AnnouncementsService = AnnouncementsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        notifications_service_1.NotificationsService])
], AnnouncementsService);
//# sourceMappingURL=announcements.service.js.map
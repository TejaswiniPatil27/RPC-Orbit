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
var TasksService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TasksService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const notifications_service_1 = require("../notifications/notifications.service");
const audit_service_1 = require("../audit/audit.service");
const TASK_INCLUDE = {
    assignee: { select: { id: true, employeeCode: true, fullName: true } },
    department: { select: { id: true, name: true } },
    createdBy: { select: { id: true, employeeCode: true, fullName: true } },
};
let TasksService = TasksService_1 = class TasksService {
    prisma;
    notifications;
    audit;
    logger = new common_1.Logger(TasksService_1.name);
    constructor(prisma, notifications, audit) {
        this.prisma = prisma;
        this.notifications = notifications;
        this.audit = audit;
    }
    async nextTaskNumber() {
        const last = await this.prisma.task.findFirst({
            orderBy: { createdAt: 'desc' },
            select: { taskNumber: true },
        });
        const lastNum = last?.taskNumber ? parseInt(last.taskNumber.replace(/\D/g, ''), 10) || 0 : 0;
        const count = await this.prisma.task.count();
        const next = Math.max(lastNum, count) + 1;
        return `TSK-${String(next).padStart(4, '0')}`;
    }
    async getAssignees() {
        return this.prisma.employee.findMany({
            where: {
                employmentStatus: { in: [client_1.EmploymentStatus.ACTIVE, client_1.EmploymentStatus.ON_NOTICE] },
            },
            select: {
                id: true,
                employeeCode: true,
                fullName: true,
                department: { select: { id: true, name: true } },
                designation: { select: { id: true, name: true } },
            },
            orderBy: { fullName: 'asc' },
        });
    }
    async create(dto, createdById) {
        const taskNumber = await this.nextTaskNumber();
        const task = await this.prisma.task.create({
            data: {
                taskNumber,
                title: dto.title.trim(),
                description: dto.description?.trim() || null,
                instructions: dto.instructions?.trim() || null,
                priority: dto.priority || client_1.TaskPriority.MEDIUM,
                status: client_1.TaskStatus.NOT_STARTED,
                dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
                assigneeId: dto.assigneeId || undefined,
                departmentId: dto.departmentId || undefined,
                createdById,
            },
            include: TASK_INCLUDE,
        });
        await this.audit.log({
            actorId: createdById,
            action: 'TASK_CREATED',
            entityType: 'Task',
            entityId: task.id,
            after: task,
        });
        if (dto.assigneeId && dto.assigneeId !== createdById) {
            const assignerName = task.createdBy?.fullName || 'Someone';
            await this.notifications.notifyUser({
                userId: dto.assigneeId,
                title: `New Task Assigned: ${task.taskNumber}`,
                body: `${assignerName} assigned you "${task.title}"`,
                type: 'TASK',
                entityId: task.id,
                data: { event: 'TASK_ASSIGNED' },
            });
        }
        return task;
    }
    getTaskLocalDateString(dueDate, tzOffsetMinutes) {
        const iso = dueDate.toISOString();
        if (iso.endsWith('T00:00:00.000Z')) {
            return iso.slice(0, 10);
        }
        return this.formatDateInOffset(dueDate, tzOffsetMinutes);
    }
    addDaysToDateString(dateStr, days) {
        const [y, m, d] = dateStr.split('-').map(Number);
        const utc = new Date(Date.UTC(y, m - 1, d + days));
        return utc.toISOString().slice(0, 10);
    }
    toFilterDateString(value, tzOffsetMinutes) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return value;
        }
        return this.formatDateInOffset(new Date(value), tzOffsetMinutes);
    }
    async findAll(filters) {
        const tzOffset = filters.tzOffsetMinutes ?? new Date().getTimezoneOffset();
        const where = {
            departmentId: filters.departmentId || undefined,
            priority: filters.priority || undefined,
            createdById: filters.createdById || undefined,
        };
        if (filters.assigneeId === 'UNASSIGNED') {
            where.assigneeId = null;
        }
        else if (filters.assigneeId) {
            where.assigneeId = filters.assigneeId;
        }
        if (filters.status) {
            where.status = filters.status;
        }
        let rangeFrom;
        let rangeTo;
        let overdueBefore;
        if (filters.dueDatePreset === 'NO_DUE_DATE') {
            where.dueDate = null;
        }
        else if (filters.dueDatePreset === 'TODAY') {
            const today = this.formatDateInOffset(new Date(), tzOffset);
            rangeFrom = today;
            rangeTo = today;
        }
        else if (filters.dueDatePreset === 'UPCOMING') {
            const today = this.formatDateInOffset(new Date(), tzOffset);
            rangeFrom = today;
            rangeTo = this.addDaysToDateString(today, 7);
        }
        else if (filters.dueDatePreset === 'OVERDUE') {
            overdueBefore = this.formatDateInOffset(new Date(), tzOffset);
            if (!filters.status) {
                where.status = { notIn: [client_1.TaskStatus.COMPLETED, client_1.TaskStatus.CANCELLED] };
            }
        }
        else if (filters.dueDateFrom || filters.dueDateTo) {
            if (filters.dueDateFrom) {
                rangeFrom = this.toFilterDateString(filters.dueDateFrom, tzOffset);
            }
            if (filters.dueDateTo) {
                rangeTo = this.toFilterDateString(filters.dueDateTo, tzOffset);
            }
        }
        if (overdueBefore) {
            where.dueDate = {
                lt: new Date(new Date(`${overdueBefore}T00:00:00.000Z`).getTime() + 18 * 3600_000),
            };
        }
        else if (rangeFrom || rangeTo) {
            where.dueDate = {
                gte: rangeFrom
                    ? new Date(new Date(`${rangeFrom}T00:00:00.000Z`).getTime() - 18 * 3600_000)
                    : undefined,
                lte: rangeTo
                    ? new Date(new Date(`${rangeTo}T23:59:59.999Z`).getTime() + 18 * 3600_000)
                    : undefined,
            };
        }
        const tasks = await this.prisma.task.findMany({
            where,
            include: TASK_INCLUDE,
            orderBy: { createdAt: 'desc' },
        });
        if (overdueBefore) {
            return tasks.filter((t) => t.dueDate && this.getTaskLocalDateString(t.dueDate, tzOffset) < overdueBefore);
        }
        if (rangeFrom || rangeTo) {
            return tasks.filter((t) => {
                if (!t.dueDate)
                    return false;
                const localDate = this.getTaskLocalDateString(t.dueDate, tzOffset);
                if (rangeFrom && localDate < rangeFrom)
                    return false;
                if (rangeTo && localDate > rangeTo)
                    return false;
                return true;
            });
        }
        return tasks;
    }
    formatDateInOffset(date, tzOffsetMinutes) {
        const localMs = date.getTime() - tzOffsetMinutes * 60_000;
        return new Date(localMs).toISOString().slice(0, 10);
    }
    async getSummary(params) {
        const tzOffset = params.tzOffsetMinutes ?? new Date().getTimezoneOffset();
        const targetDate = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
            ? params.date
            : this.formatDateInOffset(new Date(), tzOffset);
        const whereScope = params.scope === 'my' ? { assigneeId: params.userId } : {};
        const [groupedCounts, candidateDueTasks] = await Promise.all([
            this.prisma.task.groupBy({
                by: ['status'],
                where: whereScope,
                _count: { _all: true },
            }),
            this.prisma.task.findMany({
                where: {
                    ...whereScope,
                    dueDate: {
                        gte: new Date(`${targetDate}T00:00:00.000Z`),
                        lte: new Date(new Date(`${targetDate}T23:59:59.999Z`).getTime() + 18 * 3600_000),
                    },
                },
                include: TASK_INCLUDE,
                orderBy: [{ status: 'asc' }, { priority: 'asc' }, { createdAt: 'desc' }],
            }),
        ]);
        const earlierCandidates = await this.prisma.task.findMany({
            where: {
                ...whereScope,
                dueDate: {
                    gte: new Date(new Date(`${targetDate}T00:00:00.000Z`).getTime() - 18 * 3600_000),
                    lt: new Date(`${targetDate}T00:00:00.000Z`),
                },
            },
            include: TASK_INCLUDE,
            orderBy: [{ status: 'asc' }, { priority: 'asc' }, { createdAt: 'desc' }],
        });
        const isDueOnTargetDate = (dueDate) => {
            if (!dueDate)
                return false;
            const iso = dueDate.toISOString();
            if (iso.endsWith('T00:00:00.000Z') && iso.slice(0, 10) === targetDate) {
                return true;
            }
            return this.formatDateInOffset(dueDate, tzOffset) === targetDate;
        };
        const todayTasks = [...earlierCandidates, ...candidateDueTasks].filter((t) => isDueOnTargetDate(t.dueDate));
        const countMap = {
            NOT_STARTED: 0,
            IN_PROGRESS: 0,
            COMPLETED: 0,
            CANCELLED: 0,
        };
        for (const row of groupedCounts) {
            countMap[row.status] = row._count._all;
        }
        const activeTodayTasks = todayTasks.filter((t) => t.status !== client_1.TaskStatus.CANCELLED);
        const completedToday = activeTodayTasks.filter((t) => t.status === client_1.TaskStatus.COMPLETED).length;
        const totalToday = activeTodayTasks.length;
        const percentage = totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100);
        return {
            date: targetDate,
            scope: params.scope,
            counts: {
                notStarted: countMap.NOT_STARTED,
                inProgress: countMap.IN_PROGRESS,
                completed: countMap.COMPLETED,
                cancelled: countMap.CANCELLED,
            },
            todayProgress: {
                total: totalToday,
                completed: completedToday,
                percentage,
            },
            todayTasks,
        };
    }
    async findOne(id) {
        const task = await this.prisma.task.findUnique({
            where: { id },
            include: {
                ...TASK_INCLUDE,
                progressHistory: {
                    include: {
                        updatedBy: { select: { id: true, employeeCode: true, fullName: true } },
                    },
                    orderBy: { createdAt: 'desc' },
                },
                comments: {
                    include: { author: { select: { id: true, fullName: true } } },
                    orderBy: { createdAt: 'asc' },
                },
            },
        });
        if (!task)
            throw new common_1.NotFoundException('Task not found');
        return task;
    }
    async update(id, dto, userId) {
        const existing = await this.prisma.task.findUnique({ where: { id } });
        if (!existing)
            throw new common_1.NotFoundException('Task not found');
        if (existing.createdById !== userId) {
            throw new common_1.ForbiddenException('Only the task creator can edit this task');
        }
        const updated = await this.prisma.task.update({
            where: { id },
            data: {
                title: dto.title !== undefined ? dto.title.trim() : undefined,
                description: dto.description !== undefined ? dto.description?.trim() || null : undefined,
                instructions: dto.instructions !== undefined ? dto.instructions?.trim() || null : undefined,
                priority: dto.priority,
                dueDate: dto.dueDate !== undefined ? (dto.dueDate ? new Date(dto.dueDate) : null) : undefined,
                assigneeId: dto.assigneeId !== undefined ? dto.assigneeId || null : undefined,
                departmentId: dto.departmentId !== undefined ? dto.departmentId || null : undefined,
            },
            include: TASK_INCLUDE,
        });
        await this.audit.log({
            actorId: userId,
            action: 'TASK_UPDATED',
            entityType: 'Task',
            entityId: updated.id,
            before: existing,
            after: updated,
        });
        if (dto.assigneeId &&
            dto.assigneeId !== existing.assigneeId &&
            dto.assigneeId !== userId) {
            const assignerName = updated.createdBy?.fullName || 'Someone';
            await this.notifications.notifyUser({
                userId: dto.assigneeId,
                title: `Task Assigned: ${updated.taskNumber}`,
                body: `${assignerName} assigned you "${updated.title}"`,
                type: 'TASK',
                entityId: updated.id,
                data: { event: 'TASK_ASSIGNED' },
            });
        }
        if (existing.createdById !== userId) {
            await this.notifications.notifyUser({
                userId: existing.createdById,
                title: `Task Updated: ${updated.taskNumber}`,
                body: `"${updated.title}" was updated.`,
                type: 'TASK',
                entityId: updated.id,
                data: { event: 'TASK_UPDATED' },
            });
        }
        return updated;
    }
    async updateProgress(id, dto, userId) {
        const task = await this.prisma.task.findUnique({ where: { id } });
        if (!task)
            throw new common_1.NotFoundException('Task not found');
        const [updatedTask] = await this.prisma.$transaction([
            this.prisma.task.update({
                where: { id },
                data: {
                    status: dto.status,
                    completionDate: dto.status === client_1.TaskStatus.COMPLETED ? new Date() : null,
                },
                include: TASK_INCLUDE,
            }),
            this.prisma.taskProgressHistory.create({
                data: {
                    taskId: id,
                    updatedById: userId,
                    status: dto.status,
                    progressUpdate: dto.progressUpdate?.trim() || null,
                },
            }),
        ]);
        const fullTask = await this.findOne(updatedTask.id);
        await this.audit.log({
            actorId: userId,
            action: 'TASK_PROGRESS_UPDATED',
            entityType: 'Task',
            entityId: updatedTask.id,
            before: {
                status: task.status,
                completionDate: task.completionDate,
            },
            after: {
                status: updatedTask.status,
                completionDate: updatedTask.completionDate,
                progressUpdate: dto.progressUpdate?.trim() || null,
            },
        });
        if (task.createdById !== userId) {
            const actor = await this.prisma.employee.findUnique({
                where: { id: userId },
                select: { fullName: true },
            });
            const actorName = actor?.fullName || 'An employee';
            const statusLabel = dto.status
                .toLowerCase()
                .split('_')
                .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                .join(' ');
            const note = dto.progressUpdate?.trim();
            const snippet = note ? `: ${note.length > 80 ? `${note.slice(0, 77)}...` : note}` : '';
            await this.notifications.notifyUser({
                userId: task.createdById,
                title: `Task Updated: ${updatedTask.taskNumber}`,
                body: `${actorName} marked "${updatedTask.title}" as ${statusLabel}${snippet}`,
                type: 'TASK',
                entityId: updatedTask.id,
                data: { event: 'TASK_UPDATED' },
            });
        }
        return fullTask;
    }
    async getHistory(id) {
        const task = await this.prisma.task.findUnique({ where: { id }, select: { id: true } });
        if (!task)
            throw new common_1.NotFoundException('Task not found');
        return this.prisma.taskProgressHistory.findMany({
            where: { taskId: id },
            include: {
                updatedBy: { select: { id: true, employeeCode: true, fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async addComment(taskId, authorId, content) {
        const task = await this.prisma.task.findUnique({
            where: { id: taskId },
            select: { id: true, taskNumber: true, title: true, createdById: true, assigneeId: true },
        });
        if (!task)
            throw new common_1.NotFoundException('Task not found');
        const comment = await this.prisma.taskComment.create({
            data: { taskId, authorId, content },
            include: { author: { select: { id: true, fullName: true } } },
        });
        await this.audit.log({
            actorId: authorId,
            action: 'TASK_COMMENT_ADDED',
            entityType: 'TaskComment',
            entityId: comment.id,
            after: comment,
        });
        const authorName = comment.author?.fullName || 'Someone';
        const snippet = content.length > 80 ? `${content.slice(0, 77)}...` : content;
        const recipients = new Set();
        if (task.createdById && task.createdById !== authorId) {
            recipients.add(task.createdById);
        }
        if (task.assigneeId && task.assigneeId !== authorId) {
            recipients.add(task.assigneeId);
        }
        for (const recipientId of recipients) {
            await this.notifications.notifyUser({
                userId: recipientId,
                title: `New Comment on ${task.taskNumber}`,
                body: `${authorName}: ${snippet}`,
                type: 'TASK',
                entityId: task.id,
                data: { event: 'TASK_COMMENTED' },
            });
        }
        return comment;
    }
    async checkOverdueTasks() {
        const overdue = await this.prisma.task.findMany({
            where: {
                status: { in: [client_1.TaskStatus.NOT_STARTED, client_1.TaskStatus.IN_PROGRESS] },
                dueDate: { lt: new Date() },
                assigneeId: { not: null },
            },
        });
        for (const t of overdue) {
            if (t.assigneeId) {
                await this.notifications.notifyUser({
                    userId: t.assigneeId,
                    title: `Overdue Task: ${t.taskNumber}`,
                    body: `"${t.title}" is past its due date.`,
                    type: 'TASK',
                    entityId: t.id,
                    data: { event: 'TASK_OVERDUE' },
                });
            }
        }
        this.logger.log(`Checked overdue tasks: ${overdue.length} notified.`);
    }
};
exports.TasksService = TasksService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_9AM),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TasksService.prototype, "checkOverdueTasks", null);
exports.TasksService = TasksService = TasksService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        notifications_service_1.NotificationsService,
        audit_service_1.AuditService])
], TasksService);
//# sourceMappingURL=tasks.service.js.map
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
let TasksService = TasksService_1 = class TasksService {
    prisma;
    notifications;
    logger = new common_1.Logger(TasksService_1.name);
    constructor(prisma, notifications) {
        this.prisma = prisma;
        this.notifications = notifications;
    }
    async nextTaskNumber() {
        const count = await this.prisma.task.count();
        return `TSK-${String(count + 1).padStart(4, '0')}`;
    }
    async create(dto, createdById) {
        const taskNumber = await this.nextTaskNumber();
        const task = await this.prisma.task.create({
            data: {
                taskNumber,
                title: dto.title,
                description: dto.description,
                priority: dto.priority || client_1.TaskPriority.MEDIUM,
                dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
                assigneeId: dto.assigneeId,
                departmentId: dto.departmentId,
                createdById,
            },
            include: {
                assignee: { select: { id: true, employeeCode: true, fullName: true } },
                department: { select: { id: true, name: true } },
            },
        });
        if (dto.assigneeId) {
            await this.notifications.notifyUser({
                userId: dto.assigneeId,
                title: `New Task Assigned: ${task.taskNumber}`,
                body: task.title,
                type: 'TASK',
                entityId: task.id,
            });
        }
        return task;
    }
    async findAll(filters) {
        return this.prisma.task.findMany({
            where: {
                assigneeId: filters.assigneeId || undefined,
                departmentId: filters.departmentId || undefined,
                status: filters.status || undefined,
            },
            include: {
                assignee: { select: { id: true, employeeCode: true, fullName: true } },
                department: { select: { id: true, name: true } },
                createdBy: { select: { id: true, fullName: true } },
                comments: {
                    include: { author: { select: { id: true, fullName: true } } },
                    orderBy: { createdAt: 'asc' },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async updateStatus(id, status) {
        const task = await this.prisma.task.findUnique({ where: { id } });
        if (!task)
            throw new common_1.NotFoundException('Task not found');
        return this.prisma.task.update({
            where: { id },
            data: {
                status,
                completionDate: status === client_1.TaskStatus.COMPLETED ? new Date() : null,
            },
        });
    }
    async addComment(taskId, authorId, content) {
        return this.prisma.taskComment.create({
            data: { taskId, authorId, content },
            include: { author: { select: { id: true, fullName: true } } },
        });
    }
    async checkOverdueTasks() {
        const overdue = await this.prisma.task.findMany({
            where: {
                status: { in: [client_1.TaskStatus.PENDING, client_1.TaskStatus.IN_PROGRESS] },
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
        notifications_service_1.NotificationsService])
], TasksService);
//# sourceMappingURL=tasks.service.js.map
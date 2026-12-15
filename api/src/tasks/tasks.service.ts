import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async nextTaskNumber(): Promise<string> {
    const count = await this.prisma.task.count();
    return `TSK-${String(count + 1).padStart(4, '0')}`;
  }

  async create(
    dto: {
      title: string;
      description?: string;
      priority?: TaskPriority;
      dueDate?: string;
      assigneeId?: string;
      departmentId?: string;
    },
    createdById: string,
  ) {
    const taskNumber = await this.nextTaskNumber();
    const task = await this.prisma.task.create({
      data: {
        taskNumber,
        title: dto.title,
        description: dto.description,
        priority: dto.priority || TaskPriority.MEDIUM,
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

  async findAll(filters: { assigneeId?: string; departmentId?: string; status?: TaskStatus }) {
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

  async updateStatus(id: string, status: TaskStatus) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');

    return this.prisma.task.update({
      where: { id },
      data: {
        status,
        completionDate: status === TaskStatus.COMPLETED ? new Date() : null,
      },
    });
  }

  async addComment(taskId: string, authorId: string, content: string) {
    return this.prisma.taskComment.create({
      data: { taskId, authorId, content },
      include: { author: { select: { id: true, fullName: true } } },
    });
  }

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async checkOverdueTasks() {
    const overdue = await this.prisma.task.findMany({
      where: {
        status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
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
}

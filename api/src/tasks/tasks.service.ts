import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EmploymentStatus, TaskPriority, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTaskDto, UpdateTaskDto, UpdateTaskProgressDto } from './dto/task.dto';

const TASK_INCLUDE = {
  assignee: { select: { id: true, employeeCode: true, fullName: true } },
  department: { select: { id: true, name: true } },
  createdBy: { select: { id: true, employeeCode: true, fullName: true } },
};

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async nextTaskNumber(): Promise<string> {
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
        employmentStatus: { in: [EmploymentStatus.ACTIVE, EmploymentStatus.ON_NOTICE] },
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

  async create(dto: CreateTaskDto, createdById: string) {
    const taskNumber = await this.nextTaskNumber();
    const task = await this.prisma.task.create({
      data: {
        taskNumber,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        instructions: dto.instructions?.trim() || null,
        priority: dto.priority || TaskPriority.MEDIUM,
        status: TaskStatus.NOT_STARTED,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        assigneeId: dto.assigneeId || undefined,
        departmentId: dto.departmentId || undefined,
        createdById,
      },
      include: TASK_INCLUDE,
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
      include: TASK_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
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
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    const existing = await this.prisma.task.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Task not found');
    if (existing.createdById !== userId) {
      throw new ForbiddenException('Only the task creator can edit this task');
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

    if (dto.assigneeId && dto.assigneeId !== existing.assigneeId) {
      await this.notifications.notifyUser({
        userId: dto.assigneeId,
        title: `Task Assigned: ${updated.taskNumber}`,
        body: updated.title,
        type: 'TASK',
        entityId: updated.id,
      });
    }

    return updated;
  }

  async updateProgress(id: string, dto: UpdateTaskProgressDto, userId: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');

    const [updatedTask] = await this.prisma.$transaction([
      this.prisma.task.update({
        where: { id },
        data: {
          status: dto.status,
          completionDate: dto.status === TaskStatus.COMPLETED ? new Date() : null,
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

    return this.findOne(updatedTask.id);
  }

  async getHistory(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id }, select: { id: true } });
    if (!task) throw new NotFoundException('Task not found');

    return this.prisma.taskProgressHistory.findMany({
      where: { taskId: id },
      include: {
        updatedBy: { select: { id: true, employeeCode: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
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
        status: { in: [TaskStatus.NOT_STARTED, TaskStatus.IN_PROGRESS] },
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
